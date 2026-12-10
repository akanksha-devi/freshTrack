const Household = require('../models/Household');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const policy = require('../utils/householdPolicy');
const { generateToken, hashToken } = require('../utils/tokens');

const MAX_OWNED = 10;
const MAX_MEMBERS = 20;
const MAX_PENDING = 20;
const INVITE_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

const notFound = () => new ApiError(404, 'Household not found');
const invitationGone = () => new ApiError(410, 'This invitation has expired or was already used');

const roleIn = (household, userId) => household.members.find((m) => m.userId.equals(userId))?.role;

const toSummary = (h, userId) => ({
  id: h._id,
  name: h.name,
  ownerId: h.ownerId,
  myRole: roleIn(h, userId),
  memberCount: h.members.length,
  createdAt: h.createdAt,
});

const toInvitation = (i) => ({ id: i._id, email: i.email, role: i.role, expiresAt: i.expiresAt });

/** Loads a household only if `user` is a member. Non-members get 404, so existence is not revealed. */
async function loadAsMember(user, householdId, { withInvitations = false } = {}) {
  const query = Household.findOne({ _id: householdId, 'members.userId': user._id });
  if (!withInvitations) query.select('-invitations'); // invitation hashes are never loaded by default
  const doc = await query;
  if (!doc) throw notFound();
  return { doc, role: roleIn(doc, user._id) };
}

exports.create = async (user, name) => {
  const owned = await Household.countDocuments({ ownerId: user._id });
  if (owned >= MAX_OWNED) throw new ApiError(409, `You can own at most ${MAX_OWNED} households`);
  const h = await Household.create({ name, ownerId: user._id, members: [{ userId: user._id, role: 'owner' }] });
  return toSummary(h, user._id);
};

exports.listForUser = async (user) => {
  const list = await Household.find({ 'members.userId': user._id }).select('-invitations').sort({ name: 1 });
  return list.map((h) => toSummary(h, user._id));
};

exports.getForUser = async (user, householdId) => {
  const h = await Household.findOne({ _id: householdId, 'members.userId': user._id }).select('-invitations').lean();
  if (!h) throw notFound();
  const users = await User.find({ _id: { $in: h.members.map((m) => m.userId) } }).select('name email').lean();
  const byId = new Map(users.map((u) => [String(u._id), u]));
  return {
    id: h._id,
    name: h.name,
    ownerId: h.ownerId,
    myRole: h.members.find((m) => String(m.userId) === String(user._id)).role,
    members: h.members.map((m) => ({
      userId: m.userId,
      name: byId.get(String(m.userId))?.name ?? 'Unknown user',
      email: byId.get(String(m.userId))?.email ?? '',
      role: m.role,
      joinedAt: m.joinedAt,
    })),
  };
};

// Ownership is part of the query itself, never taken from client input.
exports.rename = async (user, householdId, name) => {
  const updated = await Household.findOneAndUpdate(
    { _id: householdId, ownerId: user._id },
    { name },
    { new: true, runValidators: true }
  ).select('-invitations');
  if (updated) return toSummary(updated, user._id);

  const isMember = await Household.exists({ _id: householdId, 'members.userId': user._id });
  throw isMember ? new ApiError(403, 'Only the household owner can do this') : notFound();
};

// ---------------------------------------------------------------- invitations

exports.invite = async (user, householdId, { email, role }) => {
  const { doc, role: myRole } = await loadAsMember(user, householdId, { withInvitations: true });
  if (!policy.canInvite(myRole)) throw new ApiError(403, 'Only the household owner can invite people');
  if (email === user.email) throw new ApiError(400, 'You are already in this household');
  if (doc.members.length >= MAX_MEMBERS) throw new ApiError(409, `A household can have at most ${MAX_MEMBERS} members`);

  const existingUser = await User.findOne({ email }).select('_id');
  if (existingUser && doc.members.some((m) => m.userId.equals(existingUser._id))) {
    throw new ApiError(409, 'This person is already a member');
  }

  const now = new Date();
  const pending = doc.invitations.filter((i) => i.status === 'pending' && i.expiresAt > now);
  if (pending.some((i) => i.email === email)) {
    throw new ApiError(409, 'An invitation for this email is already pending. Revoke it first to create a new one.');
  }
  if (pending.length >= MAX_PENDING) throw new ApiError(409, 'Too many pending invitations. Revoke some first.');

  const token = generateToken();
  const updated = await Household.findOneAndUpdate(
    { _id: householdId, ownerId: user._id },
    {
      $push: {
        invitations: {
          email, role, tokenHash: hashToken(token), status: 'pending', invitedBy: user._id,
          expiresAt: new Date(now.getTime() + INVITE_DAYS * DAY_MS),
        },
      },
    },
    { new: true }
  );
  if (!updated) throw new ApiError(403, 'Only the household owner can invite people');
  // The raw token is returned exactly once. It cannot be recovered later.
  return { token, invitation: toInvitation(updated.invitations[updated.invitations.length - 1]) };
};

exports.listInvitations = async (user, householdId) => {
  const { doc, role } = await loadAsMember(user, householdId, { withInvitations: true });
  if (role !== 'owner') throw new ApiError(403, 'Only the household owner can see invitations');
  const now = new Date();
  return doc.invitations.filter((i) => i.status === 'pending' && i.expiresAt > now).map(toInvitation);
};

exports.revokeInvitation = async (user, householdId, invitationId) => {
  const { role } = await loadAsMember(user, householdId);
  if (role !== 'owner') throw new ApiError(403, 'Only the household owner can revoke invitations');
  const res = await Household.updateOne(
    { _id: householdId, ownerId: user._id, invitations: { $elemMatch: { _id: invitationId, status: 'pending' } } },
    { $set: { 'invitations.$.status': 'revoked' } }
  );
  if (!res.matchedCount) throw new ApiError(404, 'Invitation not found or no longer pending');
};

/**
 * Accepting needs BOTH the secret token and a logged-in account whose email matches the invitation.
 * The final update is a single atomic operation that re-checks "still pending, not expired, not already
 * a member", so two simultaneous accepts cannot both succeed.
 */
exports.acceptInvitation = async (user, token) => {
  const tokenHash = hashToken(token);
  const doc = await Household.findOne({ 'invitations.tokenHash': tokenHash }).select('name members invitations');
  const invitation = doc?.invitations.find((i) => i.tokenHash === tokenHash);
  if (!invitation) throw new ApiError(404, 'This invitation link is not valid');
  if (invitation.status !== 'pending' || invitation.expiresAt <= new Date()) throw invitationGone();
  if (invitation.email !== user.email) {
    throw new ApiError(403, 'This invitation was sent to a different email address. Log in with the invited address.');
  }
  if (doc.members.some((m) => m.userId.equals(user._id))) throw new ApiError(409, 'You are already a member of this household');
  if (doc.members.length >= MAX_MEMBERS) throw new ApiError(409, 'This household is full');

  const res = await Household.updateOne(
    {
      _id: doc._id,
      'members.userId': { $ne: user._id },
      invitations: { $elemMatch: { tokenHash, status: 'pending', expiresAt: { $gt: new Date() } } },
    },
    {
      $push: { members: { userId: user._id, role: invitation.role, joinedAt: new Date() } },
      $set: { 'invitations.$[inv].status': 'accepted' },
    },
    { arrayFilters: [{ 'inv.tokenHash': tokenHash }] }
  );
  if (!res.matchedCount) throw invitationGone();
  return { id: doc._id, name: doc.name, role: invitation.role };
};

// ---------------------------------------------------------------- members

exports.changeRole = async (user, householdId, targetUserId, role) => {
  const { doc, role: myRole } = await loadAsMember(user, householdId);
  const target = doc.members.find((m) => m.userId.equals(targetUserId));
  if (!target) throw new ApiError(404, 'Member not found');
  if (!policy.canChangeRole({ requesterRole: myRole, targetRole: target.role })) {
    throw new ApiError(403, myRole === 'owner' ? "The owner's role can't be changed" : 'Only the household owner can change roles');
  }
  const res = await Household.updateOne(
    { _id: householdId, ownerId: user._id, members: { $elemMatch: { userId: targetUserId, role: { $ne: 'owner' } } } },
    { $set: { 'members.$.role': role } }
  );
  if (!res.matchedCount) throw new ApiError(409, 'Membership changed while you were editing. Reload and try again.');
  return { userId: targetUserId, role };
};

exports.removeMember = async (user, householdId, targetUserId) => {
  const { doc, role: myRole } = await loadAsMember(user, householdId);
  const target = doc.members.find((m) => m.userId.equals(targetUserId));
  if (!target) throw new ApiError(404, 'Member not found');
  const allowed = policy.canRemoveMember({ requesterId: user._id, requesterRole: myRole, targetId: targetUserId, targetRole: target.role });
  if (!allowed) {
    throw new ApiError(403, target.role === 'owner' ? "The owner can't be removed and can't leave" : 'Only the household owner can remove other members');
  }
  const res = await Household.updateOne(
    { _id: householdId, members: { $elemMatch: { userId: targetUserId, role: { $ne: 'owner' } } } },
    { $pull: { members: { userId: targetUserId } } }
  );
  if (!res.matchedCount) throw new ApiError(409, 'Membership changed while you were editing. Reload and try again.');
};
