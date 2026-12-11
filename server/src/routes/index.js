const router = require('express').Router();

router.get('/health', (_req, res) => res.json({ success: true, data: { status: 'ok', time: new Date().toISOString() } }));
router.use('/auth', require('./authRoutes'));
router.use('/households', require('./householdRoutes'));
router.use('/pantry', require('./pantryRoutes'));
router.use('/recipes', require('./recipeRoutes'));
router.use('/rescue', require('./rescueRoutes'));
router.use('/waste', require('./wasteRoutes'));

module.exports = router;
