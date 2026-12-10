const { z } = require('zod');
const { objectId } = require('./common');

const name = z.string().trim().min(2, 'Name must be at least 2 characters').max(60);

exports.createHouseholdBody = z.object({ name });
exports.updateHouseholdBody = z.object({ name });

// Invitations can only grant member or viewer. 'owner' is deliberately not an option anywhere.
exports.inviteBody = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address').max(254),
  role: z.enum(['member', 'viewer']).default('member'),
});
exports.acceptBody = z.object({ token: z.string().trim().min(20, 'Invalid invitation').max(200) });
exports.roleBody = z.object({ role: z.enum(['member', 'viewer']) });

exports.memberParams = z.object({ householdId: objectId, userId: objectId });
exports.invitationParams = z.object({ householdId: objectId, invitationId: objectId });
