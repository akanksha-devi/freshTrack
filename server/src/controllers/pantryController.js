const svc = require('../services/pantryService');
const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/response');

const alertDays = (req) => req.user.preferences?.alertWindowDays ?? 3;

exports.list = asyncHandler(async (req, res) => {
  const { items, meta } = await svc.listItems(req.scope, req.validatedQuery, alertDays(req));
  ok(res, items, meta);
});
exports.get = asyncHandler(async (req, res) => ok(res, await svc.getItem(req.scope, req.params.itemId, alertDays(req))));
exports.create = asyncHandler(async (req, res) =>
  ok(res, await svc.createItem(req.scope, req.user, req.body, alertDays(req)), undefined, 201));
exports.replace = asyncHandler(async (req, res) =>
  ok(res, await svc.updateItem(req.scope, req.user, req.params.itemId, req.body, { replace: true }, alertDays(req))));
exports.patch = asyncHandler(async (req, res) =>
  ok(res, await svc.updateItem(req.scope, req.user, req.params.itemId, req.body, { replace: false }, alertDays(req))));
exports.remove = asyncHandler(async (req, res) => {
  await svc.deleteItem(req.scope, req.params.itemId);
  res.status(204).end();
});
exports.consume = asyncHandler(async (req, res) =>
  ok(res, await svc.consumeItem(req.scope, req.user, req.params.itemId, req.body, alertDays(req))));
exports.expiring = asyncHandler(async (req, res) => ok(res, await svc.expiring(req.scope, req.validatedQuery, alertDays(req))));
exports.summary = asyncHandler(async (req, res) => ok(res, await svc.summary(req.scope, alertDays(req))));
