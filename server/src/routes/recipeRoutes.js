const router = require('express').Router();
const ctrl = require('../controllers/phase4Controller');
const { protect } = require('../middleware/auth');
const { resolveScope } = require('../middleware/scope');
const validate = require('../middleware/validate');
const v = require('../validators/phase4');

router.use(protect);

router.get('/', validate({ query: v.recipeListQuery }), ctrl.listRecipes);
router.post('/match', resolveScope, validate({ body: v.matchBody }), ctrl.matchRecipes);
// Favourites belong to the user, not to a pantry, so they need no household scope (and viewers may use them).
router.post('/favorites/:recipeId', validate({ params: v.recipeIdParam }), ctrl.addFavorite);
router.delete('/favorites/:recipeId', validate({ params: v.recipeIdParam }), ctrl.removeFavorite);
router.get('/:recipeId', resolveScope, validate({ params: v.recipeIdParam }), ctrl.getRecipe);

module.exports = router;
