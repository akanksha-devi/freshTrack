const svc = require('../services/householdService');
const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/response');

exports.create = asyncHandler(async (req, res) => ok(res, await svc.create(req.user, req.body.name), undefined, 201));
exports.list = asyncHandler(async (req, res) => ok(res, await svc.listForUser(req.user)));
exports.get = asyncHandler(async (req, res) => ok(res, await svc.getForUser(req.user, req.params.householdId)));
exports.update = asyncHandler(async (req, res) =>
  ok(res, await svc.rename(req.user, req.params.householdId, req.body.name)));
