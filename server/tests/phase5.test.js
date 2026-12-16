const { test } = require('node:test');
const assert = require('node:assert');
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/freshtrack-test';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret';
process.env.NODE_ENV = 'test';
const v = require('../src/validators/phase5');
const { pure } = require('../src/services/analyticsService');
const { buildSuggestions } = require('../src/services/shoppingService');

const iso = (s) => new Date(s).toISOString();

// ---------------------------------------------------------------- validators
test('shopping item: positive quantity, valid unit, name required', () => {
  assert.ok(v.shoppingCreateBody.safeParse({ name: 'Milk', quantity: 2, unit: 'l' }).success);
  assert.ok(!v.shoppingCreateBody.safeParse({ name: 'Milk', quantity: 0, unit: 'l' }).success);
  assert.ok(!v.shoppingCreateBody.safeParse({ name: '  ', quantity: 1, unit: 'l' }).success);
  assert.ok(!v.shoppingCreateBody.safeParse({ name: 'Milk', quantity: 1, unit: 'bottles' }).success);
});

test('shopping patch needs at least one field', () => {
  assert.ok(!v.shoppingPatchBody.safeParse({}).success);
  assert.ok(v.shoppingPatchBody.safeParse({ isPurchased: true }).success);
});

test('purchase: adding to the pantry requires a category; defaults are safe', () => {
  assert.ok(!v.purchaseBody.safeParse({ addToPantry: true }).success);
  const ok = v.purchaseBody.parse({ addToPantry: true, category: 'dairy', expiryDate: '2026-12-30' });
  assert.equal(ok.location, 'pantry');
  assert.ok(ok.expiryDate instanceof Date);
  const plain = v.purchaseBody.parse({});
  assert.equal(plain.addToPantry, false);
  assert.ok(!v.purchaseBody.safeParse({ addToPantry: true, category: 'dairy', unitCost: -1 }).success);
});

test('analytics query: unit defaults to week, range must be ordered and at most a year', () => {
  assert.equal(v.analyticsQuery.parse({}).unit, 'week');
  assert.ok(!v.analyticsQuery.safeParse({ unit: 'day' }).success);
  assert.ok(!v.analyticsQuery.safeParse({ from: '2026-12-10', to: '2026-12-01' }).success);
  assert.ok(!v.analyticsQuery.safeParse({ from: '2024-01-01', to: '2026-01-01' }).success);
  assert.ok(v.analyticsQuery.safeParse({ from: '2026-01-01', to: '2026-12-01', unit: 'month' }).success);
});

// ---------------------------------------------------------------- analytics periods
test('weeks start on Monday and months on the 1st (UTC)', () => {
  assert.equal(pure.startOfPeriod(new Date('2026-12-10T15:30:00Z'), 'week').toISOString(), iso('2026-12-07')); // a Thursday
  assert.equal(pure.startOfPeriod(new Date('2026-12-07T00:00:00Z'), 'week').toISOString(), iso('2026-12-07')); // already Monday
  assert.equal(pure.startOfPeriod(new Date('2026-12-13T23:59:00Z'), 'week').toISOString(), iso('2026-12-07')); // a Sunday
  assert.equal(pure.startOfPeriod(new Date('2026-12-10T15:30:00Z'), 'month').toISOString(), iso('2026-12-01'));
});

test('periods between two dates are contiguous and include both ends', () => {
  assert.deepEqual(pure.periodsBetween(new Date('2026-11-25'), new Date('2026-12-12'), 'week'), [iso('2026-11-23'), iso('2026-11-30'), iso('2026-12-07')]);
  assert.deepEqual(pure.periodsBetween(new Date('2026-10-15'), new Date('2026-12-12'), 'month'), [iso('2026-10-01'), iso('2026-11-01'), iso('2026-12-01')]);
  assert.equal(pure.periodsBetween(new Date('2025-12-12'), new Date('2026-12-12'), 'week').length, 53);
});

test('range defaults to the last 90 days, treats "to" as an inclusive day, and is capped at a year', () => {
  const now = new Date('2026-12-12T10:00:00Z');
  const def = pure.resolveRange({}, now);
  assert.equal(def.to.toISOString(), now.toISOString());
  assert.equal(Math.round((def.to - def.from) / 864e5), 90);
  assert.equal(pure.resolveRange({ to: new Date('2026-12-01') }, now).to.toISOString(), '2026-12-01T23:59:59.999Z');
  const capped = pure.resolveRange({ from: new Date('2020-01-01') }, now);
  assert.equal(Math.round((capped.to - capped.from) / 864e5), 366);
});

test('quiet periods are filled with zeros so charts do not skip them', () => {
  const range = { from: new Date('2026-11-25'), to: new Date('2026-12-12') };
  const rows = [{ period: iso('2026-11-30'), entries: 2, cost: 50 }];
  const filled = pure.fillPeriods(rows, range, 'week', { entries: 0, cost: 0 });
  assert.deepEqual(filled, [
    { period: iso('2026-11-23'), entries: 0, cost: 0 },
    { period: iso('2026-11-30'), entries: 2, cost: 50 },
    { period: iso('2026-12-07'), entries: 0, cost: 0 },
  ]);
});

test('waste trends are shaped with rounded totals, a filled trend and the cost caveat', () => {
  const range = { from: new Date('2026-11-25'), to: new Date('2026-12-12') };
  const facet = {
    totals: [{ entries: 3, cost: 120.456, withoutCost: 1 }],
    trend: [{ _id: new Date('2026-12-07T00:00:00Z'), entries: 3, cost: 120.456 }],
    byCategory: [{ _id: 'dairy', entries: 2, cost: 100 }, { _id: 'uncategorised', entries: 1, cost: 20.456 }],
    topItems: [{ name: 'Milk', entries: 2, cost: 100 }],
  };
  const s = pure.shapeWaste(facet, range, 'week');
  assert.deepEqual(s.totals, { entries: 3, cost: 120.46, entriesWithoutCost: 1 });
  assert.equal(s.trend.length, 3);
  assert.deepEqual(s.trend[2], { period: iso('2026-12-07'), entries: 3, cost: 120.46 });
  assert.equal(s.trend[0].entries, 0);
  assert.equal(s.byCategory[1].category, 'uncategorised');
  assert.match(s.costNote, /no cost are counted separately/);
});

test('an empty waste history still produces a complete, zeroed trend', () => {
  const range = { from: new Date('2026-11-25'), to: new Date('2026-12-12') };
  const s = pure.shapeWaste({ totals: [], trend: [], byCategory: [], topItems: [] }, range, 'week');
  assert.deepEqual(s.totals, { entries: 0, cost: 0, entriesWithoutCost: 0 });
  assert.equal(s.trend.length, 3);
  assert.ok(s.trend.every((p) => p.entries === 0 && p.cost === 0));
});

test('consumption: uses per period plus an added / used / adjusted / wasted breakdown', () => {
  const range = { from: new Date('2026-11-25'), to: new Date('2026-12-12') };
  const facet = {
    trend: [{ _id: new Date('2026-12-07T00:00:00Z'), uses: 4 }],
    activity: [
      { _id: { period: new Date('2026-12-07T00:00:00Z'), type: 'consumed' }, events: 4 },
      { _id: { period: new Date('2026-12-07T00:00:00Z'), type: 'added' }, events: 2 },
      { _id: { period: new Date('2026-11-30T00:00:00Z'), type: 'discarded' }, events: 1 },
    ],
    topItems: [{ name: 'Milk', uses: 3 }],
  };
  const s = pure.shapeConsumption(facet, range, 'week');
  assert.equal(s.totalUses, 4);
  assert.deepEqual(s.activity[2], { period: iso('2026-12-07'), added: 2, consumed: 4, adjusted: 0, discarded: 0 });
  assert.deepEqual(s.activity[1], { period: iso('2026-11-30'), added: 0, consumed: 0, adjusted: 0, discarded: 1 });
  assert.deepEqual(s.activity[0], { period: iso('2026-11-23'), added: 0, consumed: 0, adjusted: 0, discarded: 0 });
  assert.equal(s.trend.length, 3);
});

// ---------------------------------------------------------------- restock suggestions
test('restock suggestions: skip what is already listed, size the purchase, most urgent first', () => {
  const low = [
    { _id: 'a', name: 'Milk', unit: 'l', quantity: 0.5, lowStockThreshold: 1 },
    { _id: 'b', name: 'Eggs', unit: 'pcs', quantity: 0, lowStockThreshold: 6 },
    { _id: 'c', name: 'Rice', unit: 'kg', quantity: 1, lowStockThreshold: 2 },
  ];
  const out = buildSuggestions(low, [{ name: ' milk ', unit: 'l' }]);
  assert.deepEqual(out.map((s) => s.name), ['Eggs', 'Rice']); // Milk is already on the list; Eggs (empty) comes first
  assert.equal(out[0].suggestedQuantity, 12); // back to twice the low-stock level
  assert.equal(out[1].suggestedQuantity, 3); // 2 x 2 - 1
  assert.equal(buildSuggestions(low, [{ name: 'Milk', unit: 'ml' }]).length, 3); // a different unit is a different entry
});
