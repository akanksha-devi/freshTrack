const router = require('express').Router();
const ctrl = require('../controllers/phase4Controller');
const { protect } = require('../middleware/auth');
const { resolveScope } = require('../middleware/scope');
const validate = require('../middleware/validate');
const v = require('../validators/phase4');

router.get('/', protect, resolveScope, validate({ query: v.rescueQuery }), ctrl.rescue);

module.exports = router;
