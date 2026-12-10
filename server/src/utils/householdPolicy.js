/**
 * Household permission rules as pure functions, so they can be unit-tested without a database.
 * Roles: owner (full control), member (read/write pantry), viewer (read-only).
 * Nobody can become owner through these rules: there is no ownership transfer, and the owner
 * can neither be demoted, removed, nor leave.
 */
exports.canInvite = (requesterRole) => requesterRole === 'owner';

exports.canChangeRole = ({ requesterRole, targetRole }) =>
  requesterRole === 'owner' && targetRole !== 'owner';

// The owner may remove anyone but themselves; everyone else may only remove (leave) themselves.
exports.canRemoveMember = ({ requesterId, requesterRole, targetId, targetRole }) => {
  if (targetRole === 'owner') return false;
  if (requesterRole === 'owner') return true;
  return String(requesterId) === String(targetId);
};
