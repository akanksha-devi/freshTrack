// Runs the real service code (matcher + scoring + the 20 real recipes) with the two database reads replaced by fixed data.
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/freshtrack-test';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret';
process.env.NODE_ENV = 'test';

const { test, before } = require('node:test');
const assert = require('node:assert');
const PantryItem = require('../src/models/PantryItem');
const Recipe = require('../src/models/Recipe');
const seed = require('../src/seed/recipes');
const svc = require('../src/services/rescueService');

const day = (n) => new Date(Date.UTC(...(() => { const d = new Date(); return [d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + n]; })()));
const item = (id, name, quantity, unit, expiryDate, extra = {}) => ({ _id: id, name, category: 'produce', quantity, unit, expiryDate, location: 'fridge', lowStockThreshold: null, ...extra });

const pantry = [
  item('spinach', 'Spinach', 300, 'g', day(0)),
  item('paneer', 'Paneer', 250, 'g', day(5), { category: 'dairy' }),
  item('tomato', 'Tomatoes', 5, 'pcs', day(2)),
  item('onion', 'Onion', 3, 'pcs', day(30)),
  item('yogurt', 'Old Yogurt', 2, 'pcs', day(-4), { category: 'dairy' }),
  item('butter', 'Butter', 10, 'pack', day(60), { category: 'dairy' }),
];
const recipes = seed.map((r, i) => ({ ...r, _id: `r${i}` }));
const scope = { filter: { ownerId: 'u1' }, assign: { ownerId: 'u1' }, canWrite: true };
const user = { preferences: { alertWindowDays: 3, dietaryPreferences: [] }, favoriteRecipeIds: [] };

before(() => {
  PantryItem.find = () => ({ lean: async () => pantry.map((p) => ({ ...p })) });
  Recipe.find = () => ({ lean: async () => recipes });
  Recipe.findById = (id) => ({ lean: async () => recipes.find((r) => r._id === id) || null });
});

test('Food Rescue scores match the formula exactly, rank by score, and list expired items separately', async () => {
  const r = await svc.rescue(scope, user, { limit: 10 });
  const by = Object.fromEntries(r.items.map((i) => [i.name, i]));

  // Spinach: expires today (urgency 100), 300 g of a 500 g reference (50 x 0.6 = 30), fits one recipe (33.3)
  // 0.60 x 100 + 0.25 x 30 + 0.15 x 33.3 = 72.5   (worked out by hand, independent of the code)
  assert.deepEqual(by.Spinach.components, { expiryUrgency: 100, quantityPriority: 30, recipeUsefulness: 33.3 });
  assert.equal(by.Spinach.priorityScore, 72.5);
  assert.equal(by.Spinach.level, 'high');

  // Tomatoes: 2 days left (85.7), 5 pcs of a 4 pcs reference (62.5), fits 3 or more recipes (100)
  // 0.60 x 85.7 + 0.25 x 62.5 + 0.15 x 100 = 82.1. More quantity and wider use outweigh one extra day.
  assert.equal(by.Tomatoes.priorityScore, 82.1);
  assert.equal(r.items[0].name, 'Tomatoes');

  assert.ok(r.items.every((i) => i.name !== 'Old Yogurt'), 'expired items must not be scored');
  assert.equal(r.expired.length, 1);
  assert.equal(r.expired[0].name, 'Old Yogurt');
  assert.match(r.disclaimer, /not a food-safety assessment/);
  assert.deepEqual(r.weights, { expiry: 0.6, quantity: 0.25, usefulness: 0.15 });
  for (let i = 1; i < r.items.length; i++) assert.ok(r.items[i - 1].priorityScore >= r.items[i].priorityScore);
});

test('weights are adjustable: an expiry-first weighting puts the item expiring today on top', async () => {
  const r = await svc.rescue(scope, user, { limit: 10, weights: { expiry: 0.8, quantity: 0.1, usefulness: 0.1 } });
  assert.equal(r.items[0].name, 'Spinach');
  assert.deepEqual(r.weights, { expiry: 0.8, quantity: 0.1, usefulness: 0.1 });
});

test('Palak Paneer is cookable now, and is the top recipe because it uses the most urgent items', async () => {
  const { recipes: out, meta } = await svc.matchAll(scope, user, { includeExpired: false, minCoverage: 0 });
  assert.equal(out[0].title, 'Palak Paneer');
  assert.equal(out[0].canCookNow, true);
  assert.equal(out[0].ingredientCoverage, 100);
  assert.ok(out[0].rescueItems.some((x) => x.name === 'Spinach'));
  assert.ok(meta.cookableNow >= 1);
  assert.equal(meta.excludedExpiredItems, 1);
});

test('expired items are excluded from matching by default and included on request', async () => {
  const curd = async (includeExpired) => (await svc.matchAll(scope, user, { includeExpired, minCoverage: 0 })).recipes.find((r) => r.title === 'Curd Rice');
  assert.ok(curd(false) instanceof Promise);
  assert.ok((await curd(false)).missing.includes('yogurt'));
  assert.ok(!(await curd(true)).missing.includes('yogurt'));
});

test('dietary filter removes recipes that do not carry every requested tag', async () => {
  const vegan = (await svc.matchAll(scope, user, { dietary: ['vegan'], minCoverage: 0 })).recipes;
  assert.ok(vegan.length > 0);
  assert.ok(vegan.every((r) => r.dietaryTags.includes('vegan')));
  assert.ok(!vegan.some((r) => r.title === 'Palak Paneer'));
  // no explicit choice: the user's saved preferences apply
  const withPrefs = (await svc.matchAll(scope, { ...user, preferences: { alertWindowDays: 3, dietaryPreferences: ['vegetarian'] } }, { minCoverage: 0 })).recipes;
  assert.ok(withPrefs.every((r) => r.dietaryTags.includes('vegetarian')));
});

test('minCoverage filters out weak matches; favourites are flagged', async () => {
  const strong = (await svc.matchAll(scope, user, { minCoverage: 90 })).recipes;
  assert.ok(strong.length > 0 && strong.every((r) => r.ingredientCoverage >= 90));
  const withFav = (await svc.matchAll(scope, { ...user, favoriteRecipeIds: ['r0'] }, { minCoverage: 0 })).recipes;
  assert.equal(withFav.filter((r) => r.isFavorite).length, 1);
});

test('recipe detail returns instructions and per-ingredient availability', async () => {
  const d = await svc.recipeDetail(scope, user, 'r0');
  assert.equal(d.title, 'Palak Paneer');
  assert.ok(d.instructions.length >= 2);
  const spinach = d.match.ingredients.find((i) => i.name === 'spinach');
  assert.equal(spinach.status, 'full');
  const salt = d.match.ingredients.find((i) => i.name === 'salt');
  assert.equal(salt.optional, true);
  await assert.rejects(() => svc.recipeDetail(scope, user, 'missing'), /Recipe not found/);
});

test('custom weights change the ranking and are normalised', async () => {
  const quantityOnly = await svc.rescue(scope, user, { limit: 10, weights: { expiry: 0, quantity: 1, usefulness: 0 } });
  assert.deepEqual(quantityOnly.weights, { expiry: 0, quantity: 1, usefulness: 0 });
  assert.equal(quantityOnly.items[0].name, 'Butter'); // 10 packs is by far the largest quantity relative to its reference
});
