const { test } = require('node:test');
const assert = require('node:assert');
const { getExpiryStatus, daysUntil, statusFilter } = require('../src/utils/expiry');

const now = new Date('2026-10-21T10:00:00Z');
const d = (s) => new Date(s);

test('no date -> unknown', () => assert.equal(getExpiryStatus(null, 3, now), 'unknown'));
test('yesterday -> expired', () => assert.equal(getExpiryStatus(d('2026-10-20'), 3, now), 'expired'));
test('today is expiring soon, not expired', () => assert.equal(getExpiryStatus(d('2026-10-21'), 3, now), 'expiring_soon'));
test('exactly alertDays away -> expiring soon', () => assert.equal(getExpiryStatus(d('2026-10-24'), 3, now), 'expiring_soon'));
test('alertDays + 1 away -> fresh', () => assert.equal(getExpiryStatus(d('2026-10-25'), 3, now), 'fresh'));
test('alert window is configurable', () => assert.equal(getExpiryStatus(d('2026-10-25'), 5, now), 'expiring_soon'));
test('daysUntil ignores time of day', () => assert.equal(daysUntil(d('2026-10-22'), new Date('2026-10-21T23:59:00Z')), 1));
test('statusFilter boundaries are consistent with getExpiryStatus', () => {
  const f = statusFilter('expiring_soon', 3, now).expiryDate;
  assert.equal(f.$gte.toISOString(), '2026-10-21T00:00:00.000Z');
  assert.equal(f.$lte.toISOString(), '2026-10-24T00:00:00.000Z');
});
