const router = require('express').Router();
const ctrl = require('../controllers/householdController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimit');
const { householdIdParam } = require('../validators/common');
const v = require('../validators/household');

router.use(protect);

router.post('/', validate({ body: v.createHouseholdBody }), ctrl.create);
router.get('/', ctrl.list);

// Declared before '/:householdId' routes. Token is sent in the body, not the URL, to keep it out of logs.
router.post('/invitations/accept', authLimiter, validate({ body: v.acceptBody }), ctrl.acceptInvitation);

router.get('/:householdId', validate({ params: householdIdParam }), ctrl.get);
router.patch('/:householdId', validate({ params: householdIdParam, body: v.updateHouseholdBody }), ctrl.update);

router.get('/:householdId/invitations', validate({ params: householdIdParam }), ctrl.listInvitations);
router.post('/:householdId/invitations', validate({ params: householdIdParam, body: v.inviteBody }), ctrl.invite);
router.delete('/:householdId/invitations/:invitationId', validate({ params: v.invitationParams }), ctrl.revokeInvitation);

router.patch('/:householdId/members/:userId', validate({ params: v.memberParams, body: v.roleBody }), ctrl.changeRole);
router.delete('/:householdId/members/:userId', validate({ params: v.memberParams }), ctrl.removeMember);

module.exports = router;
