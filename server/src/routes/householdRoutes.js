const router = require('express').Router();
const ctrl = require('../controllers/householdController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { householdIdParam } = require('../validators/common');
const { createHouseholdBody, updateHouseholdBody } = require('../validators/household');

router.use(protect);
router.post('/', validate({ body: createHouseholdBody }), ctrl.create);
router.get('/', ctrl.list);
router.get('/:householdId', validate({ params: householdIdParam }), ctrl.get);
router.patch('/:householdId', validate({ params: householdIdParam, body: updateHouseholdBody }), ctrl.update);
// Phase 3: POST /:householdId/invitations, PATCH|DELETE /:householdId/members/:userId

module.exports = router;
