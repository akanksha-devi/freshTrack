const { test } = require('node:test');
const assert = require('node:assert');
const fr = require('../src/services/foodRescue');
const cfg = require('../src/config/foodRescue');

const NOW = new Date('2026-12-10T10:00:00Z');
const day = (n) => new Date(Date.UTC(2026, 11, 10 + n));
const item = (id, name, over = {}) => ({ _id: id, name, category: 'produce', quantity: 1, unit: 'pcs', expiryDate: day(10), lowStockThreshold: null, location: 'fridge', ...over });
const noMatches = [];

test('expiry urgency: 100 today, linear fall to 0 at the horizon, null when expired, 0 without a date', () => {
  assert.equal(fr.expiryUrgency(0), 100);
  assert.equal(fr.expiryUrgency(7), 50);
  assert.equal(fr.expiryUrgency(14), 0);
  assert.equal(fr.expiryUrgency(30), 0);
  assert.equal(fr.expiryUrgency(-1), null);
  assert.equal(fr.expiryUrgency(null), 0);
});

test('quantity priority: reference scores 50, double scores 100, uses low-stock level when set', () => {
  assert.equal(fr.quantityPriority(500, 'g', null), 50); // default reference 500 g
  assert.equal(fr.quantityPriority(1000, 'g', null), 100);
  assert.equal(fr.quantityPriority(5000, 'g', null), 100); // capped
  assert.equal(fr.quantityPriority(10, 'pack', 4), 100);
  assert.equal(fr.quantityPriority(2, 'pack', 4), 25);
  assert.equal(fr.quantityPriority(0.5, 'kg', 0), 25); // threshold 0 falls back to the default (1 kg)
});

test('weights are normalised to sum to 1, defaults are 0.60 / 0.25 / 0.15', () => {
  assert.deepEqual(fr.normalizeWeights(), { expiry: 0.6, quantity: 0.25, usefulness: 0.15 });
  const w = fr.normalizeWeights({ expiry: 2, quantity: 1, usefulness: 1 });
  assert.ok(Math.abs(w.expiry + w.quantity + w.usefulness - 1) < 1e-9);
  assert.equal(w.expiry, 0.5);
});

test('the priority score is exactly the documented weighted sum', () => {
  // tomorrow (urgency 92.857), 4 pcs = reference (qty 50), no recipes (usefulness 0)
  const { ranked } = fr.scoreItems([item('a', 'Tomato', { quantity: 4, expiryDate: day(1) })], noMatches, { now: NOW });
  const expected = Math.round((0.6 * (100 * (1 - 1 / 14)) + 0.25 * 50 + 0.15 * 0) * 10) / 10;
  assert.equal(ranked[0].priorityScore, expected);
  assert.equal(ranked[0].components.expiryUrgency, 92.9);
  assert.equal(ranked[0].components.quantityPriority, 50);
  assert.equal(ranked[0].components.recipeUsefulness, 0);
});

test('items expiring sooner outrank items with more time, all else equal', () => {
  const { ranked } = fr.scoreItems([item('far', 'Rice', { expiryDate: day(60) }), item('soon', 'Milk', { expiryDate: day(1) }), item('mid', 'Paneer', { expiryDate: day(6) })], noMatches, { now: NOW });
  assert.deepEqual(ranked.map((r) => r.id), ['soon', 'mid', 'far']);
});

test('expired items are not scored and are listed separately with a caution', () => {
  const { ranked, expired } = fr.scoreItems([item('old', 'Yogurt', { expiryDate: day(-3) }), item('ok', 'Milk', { expiryDate: day(2) })], noMatches, { now: NOW });
  assert.equal(ranked.length, 1);
  assert.equal(expired.length, 1);
  assert.equal(expired[0].daysAgo, 3);
  assert.match(expired[0].note, /own judgement/);
});

test('recipe usefulness rises with the recipes an item can be used in', () => {
  const match = (id, cov) => ({ recipeId: id, title: `R${id}`, ingredientCoverage: cov, usedItemIds: ['a'] });
  const one = fr.scoreItems([item('a', 'Tomato')], [match('1', 100)], { now: NOW }).ranked[0];
  const three = fr.scoreItems([item('a', 'Tomato')], [match('1', 100), match('2', 100), match('3', 100)], { now: NOW }).ranked[0];
  assert.equal(one.components.recipeUsefulness, 33.3);
  assert.equal(three.components.recipeUsefulness, 100);
  assert.equal(three.recipes.length, 3);
});

test('levels follow the thresholds', () => {
  assert.equal(fr.levelFor(cfg.levels.high), 'high');
  assert.equal(fr.levelFor(cfg.levels.high - 0.1), 'medium');
  assert.equal(fr.levelFor(cfg.levels.medium), 'medium');
  assert.equal(fr.levelFor(cfg.levels.medium - 0.1), 'low');
});

test('suggested actions: use today, recipe suggestion, freeze large quantities', () => {
  const ms = [{ recipeId: '1', title: 'Palak Paneer', ingredientCoverage: 80, usedItemIds: ['a'] }];
  const { ranked } = fr.scoreItems([item('a', 'Spinach', { expiryDate: day(0), quantity: 1000, unit: 'g', category: 'produce' })], ms, { now: NOW });
  assert.ok(ranked[0].suggestedActions.includes('Use it today'));
  assert.ok(ranked[0].suggestedActions.some((a) => a.includes('Palak Paneer')));
  assert.ok(ranked[0].suggestedActions.some((a) => a.includes('freezing')));
});

test('recipes using high-priority items rank above equally complete recipes that do not', () => {
  const scored = [{ id: 'urgent', priorityScore: 90 }, { id: 'calm', priorityScore: 10 }];
  const m = (id, used) => ({ recipeId: id, title: id, ingredientCoverage: 100, quantityCoverage: 100, usedItemIds: used });
  const ranked = fr.rankRecipes([m('B', ['calm']), m('A', ['urgent'])], scored);
  assert.deepEqual(ranked.map((r) => r.recipeId), ['A', 'B']);
  assert.ok(ranked[0].rankScore > ranked[1].rankScore);
});
