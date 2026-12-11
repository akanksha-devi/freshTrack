const { test } = require('node:test');
const assert = require('node:assert');
const { normalizeName, ingredientMatches } = require('../src/utils/ingredients');
const { matchRecipe } = require('../src/services/recipeMatcher');

test('names are normalised: case, plurals, stopwords, aliases', () => {
  assert.deepEqual(normalizeName('Tomatoes'), ['tomato']);
  assert.deepEqual(normalizeName('Old Yogurt'), ['yogurt']);
  assert.deepEqual(normalizeName('CURD'), ['yogurt']);
  assert.deepEqual(normalizeName('Green Chillies'), ['green', 'chilli']);
  assert.deepEqual(normalizeName('Aloo'), ['potato']);
});

test('ingredient matching accepts more specific pantry names', () => {
  assert.ok(ingredientMatches('Basmati Rice', 'rice'));
  assert.ok(ingredientMatches('Old Yogurt', 'yogurt'));
  assert.ok(ingredientMatches('Dahi', 'yogurt'));
  assert.ok(ingredientMatches('eggs', 'egg'));
  assert.ok(ingredientMatches('Toor Dal', 'dal'));
});

test('ingredient matching rejects different products', () => {
  assert.ok(!ingredientMatches('Coconut Milk', 'milk'));
  assert.ok(!ingredientMatches('Chilli Powder', 'green chilli'));
  assert.ok(!ingredientMatches('Tomato Ketchup', 'tomato'));
  assert.ok(!ingredientMatches('Rice', 'basmati rice')); // pantry less specific than the recipe
  assert.ok(!ingredientMatches('Onion', 'tomato'));
  assert.ok(ingredientMatches('Chilli Powder', 'chilli powder')); // same product on both sides is fine
});

const item = (id, name, quantity, unit) => ({ _id: id, name, quantity, unit, expiryStatus: 'fresh' });
const recipe = (ingredients) => ({
  _id: 'r1', title: 'Test', ingredients: ingredients.map(([name, quantity, unit, optional]) => ({ name, quantity, unit, optional })),
});

test('coverage: full, partial, unit mismatch and missing ingredients', () => {
  const r = recipe([['tomato', 4, 'pcs'], ['paneer', 200, 'g'], ['butter', 1, 'tbsp'], ['spinach', 300, 'g'], ['salt', null, 'to taste', true]]);
  const m = matchRecipe(r, [item('a', 'Tomatoes', 4, 'pcs'), item('b', 'Paneer', 0.1, 'kg'), item('c', 'Butter', 10, 'pack')]);
  const by = Object.fromEntries(m.ingredients.map((l) => [l.name, l]));
  assert.equal(by.tomato.status, 'full');
  assert.equal(by.paneer.status, 'partial'); // 0.1 kg = 100 g of 200 g
  assert.equal(by.paneer.coverage, 0.5);
  assert.deepEqual(by.paneer.available, { quantity: 100, unit: 'g' });
  assert.equal(by.butter.status, 'full'); // 10 pack vs 1 tbsp cannot be compared
  assert.equal(by.butter.unitMismatch, true);
  assert.equal(by.spinach.status, 'missing');
  assert.equal(by.salt.optional, true);
  assert.equal(m.requiredCount, 4);
  assert.equal(m.ingredientCoverage, 75); // 3 of 4 required available (optional salt ignored)
  assert.equal(m.quantityCoverage, 62.5); // (1 + 0.5 + 1 + 0) / 4
  assert.deepEqual(m.missing, ['spinach']);
  assert.deepEqual(m.partial, ['paneer']);
  assert.equal(m.canCookNow, false);
});

test('quantities from several matching items are added together, across units', () => {
  const m = matchRecipe(recipe([['milk', 250, 'ml']]), [item('a', 'Milk', 0.1, 'l'), item('b', 'Full Cream Milk', 150, 'ml')]);
  assert.equal(m.ingredients[0].status, 'full');
  assert.equal(m.canCookNow, true);
  assert.equal(m.ingredientCoverage, 100);
});

test('canCookNow is true only when every required ingredient is fully available', () => {
  const r = recipe([['egg', 3, 'pcs'], ['onion', 1, 'pcs']]);
  assert.equal(matchRecipe(r, [item('a', 'Eggs', 12, 'pcs'), item('b', 'Onion', 2, 'pcs')]).canCookNow, true);
  assert.equal(matchRecipe(r, [item('a', 'Eggs', 2, 'pcs'), item('b', 'Onion', 2, 'pcs')]).canCookNow, false);
});

test('an empty pantry gives 0 coverage and lists everything as missing', () => {
  const m = matchRecipe(recipe([['egg', 3, 'pcs'], ['onion', 1, 'pcs']]), []);
  assert.equal(m.ingredientCoverage, 0);
  assert.equal(m.quantityCoverage, 0);
  assert.deepEqual(m.missing, ['egg', 'onion']);
  assert.deepEqual(m.usedItemIds, []);
});
