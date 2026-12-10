const { test } = require('node:test');
const assert = require('node:assert');
const policy = require('../src/utils/householdPolicy');
const { generateToken, hashToken } = require('../src/utils/tokens');
const v = require('../src/validators/household');
const a = require('../src/validators/auth');

const ids = { owner: '507f1f77bcf86cd799439011', member: '507f1f77bcf86cd799439012', viewer: '507f1f77bcf86cd799439013' };

test('only the owner can invite', () => {
  assert.equal(policy.canInvite('owner'), true);
  assert.equal(policy.canInvite('member'), false);
  assert.equal(policy.canInvite('viewer'), false);
});

test('only the owner can change roles, and never the owner\'s own role', () => {
  assert.equal(policy.canChangeRole({ requesterRole: 'owner', targetRole: 'member' }), true);
  assert.equal(policy.canChangeRole({ requesterRole: 'owner', targetRole: 'owner' }), false);
  assert.equal(policy.canChangeRole({ requesterRole: 'member', targetRole: 'viewer' }), false);
  assert.equal(policy.canChangeRole({ requesterRole: 'viewer', targetRole: 'viewer' }), false);
});

test('removal: owner removes others, others only leave, owner can never go', () => {
  const can = (requesterId, requesterRole, targetId, targetRole) =>
    policy.canRemoveMember({ requesterId, requesterRole, targetId, targetRole });
  assert.equal(can(ids.owner, 'owner', ids.member, 'member'), true);
  assert.equal(can(ids.owner, 'owner', ids.viewer, 'viewer'), true);
  assert.equal(can(ids.owner, 'owner', ids.owner, 'owner'), false); // owner cannot leave
  assert.equal(can(ids.member, 'member', ids.member, 'member'), true); // leaving
  assert.equal(can(ids.viewer, 'viewer', ids.viewer, 'viewer'), true); // leaving
  assert.equal(can(ids.member, 'member', ids.viewer, 'viewer'), false); // cannot remove others
  assert.equal(can(ids.member, 'member', ids.owner, 'owner'), false); // cannot remove the owner
});

test('invitation tokens are random, long, and stored only as a hash', () => {
  const t1 = generateToken();
  const t2 = generateToken();
  assert.notEqual(t1, t2);
  assert.ok(t1.length >= 40);
  assert.match(t1, /^[A-Za-z0-9_-]+$/);
  assert.equal(hashToken(t1), hashToken(t1));
  assert.match(hashToken(t1), /^[a-f0-9]{64}$/);
  assert.notEqual(hashToken(t1), t1);
});

test('invite validation: role cannot be owner, defaults to member, email normalised', () => {
  assert.ok(!v.inviteBody.safeParse({ email: 'x@y.co', role: 'owner' }).success);
  assert.ok(!v.inviteBody.safeParse({ email: 'not-an-email' }).success);
  const r = v.inviteBody.parse({ email: ' Bob@Example.COM ' });
  assert.equal(r.email, 'bob@example.com');
  assert.equal(r.role, 'member');
  assert.equal(v.inviteBody.parse({ email: 'a@b.co', role: 'viewer' }).role, 'viewer');
});

test('role change validation: owner is not assignable', () => {
  assert.ok(!v.roleBody.safeParse({ role: 'owner' }).success);
  assert.ok(!v.roleBody.safeParse({}).success);
  assert.ok(v.roleBody.safeParse({ role: 'viewer' }).success);
});

test('accept and param validation', () => {
  assert.ok(!v.acceptBody.safeParse({ token: 'short' }).success);
  assert.ok(v.acceptBody.safeParse({ token: generateToken() }).success);
  assert.ok(!v.memberParams.safeParse({ householdId: 'nope', userId: ids.member }).success);
  assert.ok(v.memberParams.safeParse({ householdId: ids.owner, userId: ids.member }).success);
  assert.ok(!v.invitationParams.safeParse({ householdId: ids.owner, invitationId: '1' }).success);
});

test('settings validation: ranges, whitelist, dedupe, non-empty', () => {
  assert.ok(!a.updateMeBody.safeParse({}).success);
  assert.ok(!a.updateMeBody.safeParse({ preferences: {} }).success);
  assert.ok(!a.updateMeBody.safeParse({ preferences: { alertWindowDays: 0 } }).success);
  assert.ok(!a.updateMeBody.safeParse({ preferences: { alertWindowDays: 15 } }).success);
  assert.ok(!a.updateMeBody.safeParse({ preferences: { alertWindowDays: 2.5 } }).success);
  assert.ok(!a.updateMeBody.safeParse({ preferences: { units: 'furlongs' } }).success);
  assert.ok(!a.updateMeBody.safeParse({ preferences: { dietaryPreferences: ['carnivore'] } }).success);
  const r = a.updateMeBody.parse({ preferences: { dietaryPreferences: ['vegan', 'vegan', 'jain'], alertWindowDays: 5 } });
  assert.deepEqual(r.preferences.dietaryPreferences, ['vegan', 'jain']);
  assert.ok(a.updateMeBody.safeParse({ name: 'Asha Rao' }).success);
});
