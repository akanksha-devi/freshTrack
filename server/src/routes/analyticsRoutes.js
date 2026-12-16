const router = require('express').Router();
const ctrl = require('../controllers/phase5Controller');
const { protect } = require('../middleware/auth');
const { resolveScope } = require('../middleware/scope');
const validate = require('../middleware/validate');
const v = require('../validators/phase5');

router.use(protect, resolveScope);

router.get('/dashboard', validate({ query: v.analyticsQuery }), ctrl.analyticsDashboard);
router.get('/waste-trends', validate({ query: v.analyticsQuery }), ctrl.wasteTrends);
router.get('/consumption', validate({ query: v.analyticsQuery }), ctrl.consumption);
router.get('/expiry', ctrl.expiry);

module.exports = router;
