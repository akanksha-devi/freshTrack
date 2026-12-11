const recipes = require('../services/recipeService');
const rescue = require('../services/rescueService');
const waste = require('../services/wasteService');
const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/response');

exports.listRecipes = asyncHandler(async (req, res) => {
  const { recipes: rows, meta } = await recipes.list(req.user, req.validatedQuery);
  ok(res, rows, meta);
});
exports.getRecipe = asyncHandler(async (req, res) => ok(res, await rescue.recipeDetail(req.scope, req.user, req.params.recipeId)));
exports.matchRecipes = asyncHandler(async (req, res) => {
  const { recipes: rows, meta } = await rescue.matchAll(req.scope, req.user, req.body);
  ok(res, rows, meta);
});
exports.addFavorite = asyncHandler(async (req, res) => ok(res, await recipes.setFavorite(req.user, req.params.recipeId, true), undefined, 201));
exports.removeFavorite = asyncHandler(async (req, res) => ok(res, await recipes.setFavorite(req.user, req.params.recipeId, false)));

exports.rescue = asyncHandler(async (req, res) => {
  const q = req.validatedQuery;
  const weights = { expiry: q.wExpiry, quantity: q.wQuantity, usefulness: q.wUsefulness };
  ok(res, await rescue.rescue(req.scope, req.user, { limit: q.limit, horizonDays: q.horizonDays, weights }));
});

exports.recordWaste = asyncHandler(async (req, res) => ok(res, await waste.record(req.scope, req.user, req.body), undefined, 201));
exports.listWaste = asyncHandler(async (req, res) => {
  const { entries, meta } = await waste.list(req.scope, req.validatedQuery);
  ok(res, entries, meta);
});
exports.wasteSummary = asyncHandler(async (req, res) => ok(res, await waste.summary(req.scope, req.validatedQuery)));
exports.history = asyncHandler(async (req, res) => {
  const { events, meta } = await waste.history(req.scope, req.validatedQuery);
  ok(res, events, meta);
});
