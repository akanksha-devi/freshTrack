const { test } = require('node:test');
const assert = require('node:assert');
const v = require('../src/validators/phase4');

const id = '507f1f77bcf86cd799439011';

test('waste: needs an existing item, or a name and a unit', () => {
  assert.ok(v.wasteBody.safeParse({ pantryItemId: id, quantity: 1 }).success);
  assert.ok(v.wasteBody.safeParse({ itemName: 'Leftover dal', unit: 'g', quantity: 200, reason: 'leftovers' }).success);
  assert.ok(!v.wasteBody.safeParse({ itemName: 'Leftover dal', quantity: 200 }).success); // no unit
  assert.ok(!v.wasteBody.safeParse({ quantity: 1 }).success); // neither
});

test('waste: positive quantity, valid reason, no negative cost, no future date', () => {
  assert.ok(!v.wasteBody.safeParse({ pantryItemId: id, quantity: 0 }).success);
  assert.ok(!v.wasteBody.safeParse({ pantryItemId: id, quantity: -1 }).success);
  assert.ok(!v.wasteBody.safeParse({ pantryItemId: id, quantity: 1, reason: 'felt like it' }).success);
  assert.ok(!v.wasteBody.safeParse({ pantryItemId: id, quantity: 1, estimatedCost: -5 }).success);
  assert.ok(!v.wasteBody.safeParse({ pantryItemId: id, quantity: 1, recordedAt: '2099-01-01' }).success);
  assert.equal(v.wasteBody.parse({ pantryItemId: id, quantity: 1 }).reason, 'other');
});

test('waste: client-supplied owner fields are stripped', () => {
  const r = v.wasteBody.parse({ pantryItemId: id, quantity: 1, ownerId: id, householdId: id });
  assert.equal(r.ownerId, undefined);
  assert.equal(r.householdId, undefined);
});

test('date ranges must be in order', () => {
  assert.ok(v.wasteSummaryQuery.safeParse({ from: '2026-12-01', to: '2026-12-10' }).success);
  assert.ok(!v.wasteSummaryQuery.safeParse({ from: '2026-12-10', to: '2026-12-01' }).success);
  assert.ok(!v.historyQuery.safeParse({ from: '2026-12-10', to: '2026-12-01' }).success);
  assert.ok(!v.historyQuery.safeParse({ eventType: 'stolen' }).success);
});

test('match body: dietary whitelist, coverage bounds, weights bounds, defaults', () => {
  const r = v.matchBody.parse({});
  assert.equal(r.includeExpired, false);
  assert.equal(r.minCoverage, 0);
  assert.equal(r.dietary, undefined); // omitted means "use saved preferences"
  assert.ok(!v.matchBody.safeParse({ dietary: ['carnivore'] }).success);
  assert.ok(!v.matchBody.safeParse({ minCoverage: 101 }).success);
  assert.ok(!v.matchBody.safeParse({ weights: { expiry: 2 } }).success);
  assert.ok(v.matchBody.safeParse({ dietary: [] }).success);
});

test('rescue query: limit capped, weights between 0 and 1, strings coerced', () => {
  const r = v.rescueQuery.parse({ limit: '5', wExpiry: '0.7' });
  assert.equal(r.limit, 5);
  assert.equal(r.wExpiry, 0.7);
  assert.ok(!v.rescueQuery.safeParse({ limit: '500' }).success);
  assert.ok(!v.rescueQuery.safeParse({ wQuantity: '3' }).success);
});

test('recipe list query defaults and tag whitelist', () => {
  const r = v.recipeListQuery.parse({});
  assert.deepEqual([r.page, r.limit, r.favorites], [1, 20, 'false']);
  assert.ok(!v.recipeListQuery.safeParse({ tag: 'paleo' }).success);
  assert.ok(!v.recipeIdParam.safeParse({ recipeId: 'nope' }).success);
});
