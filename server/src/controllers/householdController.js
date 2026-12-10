const svc = require('../services/householdService');
const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/response');

exports.create = asyncHandler(async (req, res) => ok(res, await svc.create(req.user, req.body.name), undefined, 201));
exports.list = asyncHandler(async (req, res) => ok(res, await svc.listForUser(req.user)));
exports.get = asyncHandler(async (req, res) => ok(res, await svc.getForUser(req.user, req.params.householdId)));
exports.update = asyncHandler(async (req, res) =>
  ok(res, await svc.rename(req.user, req.params.householdId, req.body.name)));

exports.invite = asyncHandler(async (req, res) =>
  ok(res, await svc.invite(req.user, req.params.householdId, req.body), undefined, 201));
exports.listInvitations = asyncHandler(async (req, res) =>
  ok(res, await svc.listInvitations(req.user, req.params.householdId)));
exports.revokeInvitation = asyncHandler(async (req, res) => {
  await svc.revokeInvitation(req.user, req.params.householdId, req.params.invitationId);
  res.status(204).end();
});
exports.acceptInvitation = asyncHandler(async (req, res) => ok(res, await svc.acceptInvitation(req.user, req.body.token)));

exports.changeRole = asyncHandler(async (req, res) =>
  ok(res, await svc.changeRole(req.user, req.params.householdId, req.params.userId, req.body.role)));
exports.removeMember = asyncHandler(async (req, res) => {
  await svc.removeMember(req.user, req.params.householdId, req.params.userId);
  res.status(204).end();
});
