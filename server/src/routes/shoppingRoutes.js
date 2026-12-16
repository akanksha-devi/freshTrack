const router = require('express').Router();
const ctrl = require('../controllers/phase5Controller');
const { protect } = require('../middleware/auth');
const { resolveScope, requireWrite } = require('../middleware/scope');
const validate = require('../middleware/validate');
const { itemIdParam } = require('../validators/common');
const v = require('../validators/phase5');

router.use(protect, resolveScope);

router.get('/', ctrl.listShopping);
router.get('/suggestions', ctrl.suggestions);
router.post('/', requireWrite, validate({ body: v.shoppingCreateBody }), ctrl.createShopping);
router.patch('/:itemId', requireWrite, validate({ params: itemIdParam, body: v.shoppingPatchBody }), ctrl.updateShopping);
router.delete('/:itemId', requireWrite, validate({ params: itemIdParam }), ctrl.removeShopping);
router.post('/:itemId/purchase', requireWrite, validate({ params: itemIdParam, body: v.purchaseBody }), ctrl.purchase);

module.exports = router;
