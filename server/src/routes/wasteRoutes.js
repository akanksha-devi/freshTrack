const router = require('express').Router();
const ctrl = require('../controllers/phase4Controller');
const { protect } = require('../middleware/auth');
const { resolveScope, requireWrite } = require('../middleware/scope');
const validate = require('../middleware/validate');
const v = require('../validators/phase4');

router.use(protect, resolveScope);

router.post('/', requireWrite, validate({ body: v.wasteBody }), ctrl.recordWaste);
router.get('/', validate({ query: v.wasteListQuery }), ctrl.listWaste);
router.get('/summary', validate({ query: v.wasteSummaryQuery }), ctrl.wasteSummary);

module.exports = router;
