const { test } = require('node:test');
const assert = require('node:assert');
const recipes = require('../src/seed/recipes');
const { UNITS, DIETARY } = require('../src/utils/constants');

test('there are at least 20 built-in recipes with unique titles', () => {
  assert.ok(recipes.length >= 20);
  assert.equal(new Set(recipes.map((r) => r.title)).size, recipes.length);
});

test('every recipe is well formed', () => {
  for (const r of recipes) {
    assert.equal(r.source, 'builtin', r.title);
    assert.ok(r.instructions.length >= 2, `${r.title} instructions`);
    assert.ok(r.prepTimeMinutes >= 0 && r.cookTimeMinutes >= 0 && r.servings >= 1, r.title);
    assert.ok(r.dietaryTags.every((t) => DIETARY.includes(t)), `${r.title} tags`);
    const required = r.ingredients.filter((i) => !i.optional);
    assert.ok(required.length >= 2, `${r.title} needs at least 2 required ingredients`);
    for (const i of r.ingredients) {
      assert.equal(i.name, i.name.toLowerCase(), `${r.title}: ${i.name}`);
      if (i.optional) assert.equal(i.unit, 'to taste', `${r.title}: ${i.name}`);
      else assert.ok(i.quantity > 0 && UNITS.includes(i.unit), `${r.title}: ${i.name} needs a positive quantity and a valid unit`);
    }
  }
});

test('vegan recipes contain no dairy, egg or meat ingredients', () => {
  const animal = ['paneer', 'milk', 'butter', 'yogurt', 'egg', 'chicken', 'ghee', 'cream'];
  for (const r of recipes.filter((x) => x.dietaryTags.includes('vegan'))) {
    for (const i of r.ingredients) assert.ok(!animal.includes(i.name), `${r.title} is tagged vegan but uses ${i.name}`);
  }
});
