const shopping = require('../services/shoppingService');
const analytics = require('../services/analyticsService');
const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/response');

const alertDays = (req) => req.user.preferences?.alertWindowDays ?? 3;

exports.listShopping = asyncHandler(async (req, res) => ok(res, await shopping.list(req.scope)));
exports.suggestions = asyncHandler(async (req, res) => ok(res, await shopping.suggestions(req.scope)));
exports.createShopping = asyncHandler(async (req, res) => ok(res, await shopping.create(req.scope, req.user, req.body), undefined, 201));
exports.updateShopping = asyncHandler(async (req, res) => ok(res, await shopping.update(req.scope, req.params.itemId, req.body)));
exports.removeShopping = asyncHandler(async (req, res) => {
  await shopping.remove(req.scope, req.params.itemId);
  res.status(204).end();
});
exports.purchase = asyncHandler(async (req, res) => ok(res, await shopping.purchase(req.scope, req.user, req.params.itemId, req.body)));

exports.analyticsDashboard = asyncHandler(async (req, res) => ok(res, await analytics.dashboard(req.scope, req.validatedQuery, alertDays(req))));
exports.wasteTrends = asyncHandler(async (req, res) => ok(res, await analytics.wasteTrends(req.scope, req.validatedQuery)));
exports.consumption = asyncHandler(async (req, res) => ok(res, await analytics.consumption(req.scope, req.validatedQuery)));
exports.expiry = asyncHandler(async (req, res) => ok(res, await analytics.expiry(req.scope, alertDays(req))));
