const router = require('express').Router();
const ctrl = require('../controllers/pantryController');
const { protect } = require('../middleware/auth');
const { resolveScope, requireWrite } = require('../middleware/scope');
const validate = require('../middleware/validate');
const { itemIdParam } = require('../validators/common');
const v = require('../validators/pantry');
const phase4 = require('../validators/phase4');
const phase4Ctrl = require('../controllers/phase4Controller');

router.use(protect, resolveScope);

router.get('/summary', ctrl.summary);
router.get('/history', validate({ query: phase4.historyQuery }), phase4Ctrl.history);
router.get('/expiring', validate({ query: v.expiringQuery }), ctrl.expiring);

router.get('/items', validate({ query: v.listQuery }), ctrl.list);
router.post('/items', requireWrite, validate({ body: v.createItemBody }), ctrl.create);
router.get('/items/:itemId', validate({ params: itemIdParam }), ctrl.get);
router.put('/items/:itemId', requireWrite, validate({ params: itemIdParam, body: v.replaceItemBody }), ctrl.replace);
router.patch('/items/:itemId', requireWrite, validate({ params: itemIdParam, body: v.patchItemBody }), ctrl.patch);
router.delete('/items/:itemId', requireWrite, validate({ params: itemIdParam }), ctrl.remove);
router.post('/items/:itemId/consume', requireWrite, validate({ params: itemIdParam, body: v.consumeBody }), ctrl.consume);

module.exports = router;
