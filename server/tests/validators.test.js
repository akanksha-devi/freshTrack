const { test } = require('node:test');
const assert = require('node:assert');
const v = require('../src/validators/pantry');
const a = require('../src/validators/auth');

const valid = { name: ' Milk ', category: 'dairy', quantity: 2, unit: 'l', expiryDate: '2026-10-25' };

test('valid item parses, trims, defaults location', () => {
  const r = v.createItemBody.safeParse(valid);
  assert.ok(r.success);
  assert.equal(r.data.name, 'Milk');
  assert.equal(r.data.location, 'pantry');
});
test('quantity 0 rejected on create', () => assert.ok(!v.createItemBody.safeParse({ ...valid, quantity: 0 }).success));
test('negative quantity rejected on create', () => assert.ok(!v.createItemBody.safeParse({ ...valid, quantity: -1 }).success));
test('quantity as string rejected', () => assert.ok(!v.createItemBody.safeParse({ ...valid, quantity: '2' }).success));
test('unknown category rejected', () => assert.ok(!v.createItemBody.safeParse({ ...valid, category: 'weapons' }).success));
test('expiry before purchase rejected', () =>
  assert.ok(!v.createItemBody.safeParse({ ...valid, purchaseDate: '2026-10-30', expiryDate: '2026-10-25' }).success));
test('client-supplied ownerId / householdId are stripped', () => {
  const r = v.createItemBody.safeParse({ ...valid, ownerId: '507f1f77bcf86cd799439011', householdId: '507f1f77bcf86cd799439011' });
  assert.ok(r.success);
  assert.equal(r.data.ownerId, undefined);
  assert.equal(r.data.householdId, undefined);
});
test('PATCH allows quantity 0 but not negative, and not empty body', () => {
  assert.ok(v.patchItemBody.safeParse({ quantity: 0 }).success);
  assert.ok(!v.patchItemBody.safeParse({ quantity: -0.5 }).success);
  assert.ok(!v.patchItemBody.safeParse({}).success);
});
test('consume requires positive quantity', () => {
  assert.ok(v.consumeBody.safeParse({ quantity: 1.5 }).success);
  assert.ok(!v.consumeBody.safeParse({ quantity: 0 }).success);
});
test('list query: sort is whitelisted, limit capped, defaults applied', () => {
  assert.ok(!v.listQuery.safeParse({ sort: 'passwordHash' }).success);
  assert.ok(!v.listQuery.safeParse({ limit: '1000' }).success);
  const r = v.listQuery.parse({});
  assert.deepEqual([r.sort, r.order, r.page, r.limit], ['expiryDate', 'asc', 1, 20]);
});
test('register: weak passwords rejected, email normalised', () => {
  assert.ok(!a.registerBody.safeParse({ name: 'Asha', email: 'a@b.co', password: 'short1' }).success);
  assert.ok(!a.registerBody.safeParse({ name: 'Asha', email: 'a@b.co', password: 'onlyletters' }).success);
  const r = a.registerBody.parse({ name: 'Asha', email: ' ASHA@Example.COM ', password: 'passw0rd123' });
  assert.equal(r.email, 'asha@example.com');
});
