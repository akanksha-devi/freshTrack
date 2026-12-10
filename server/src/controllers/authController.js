const env = require('../config/env');
const authService = require('../services/authService');
const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/response');

const startSession = (res, user) => res.cookie(env.cookieName, authService.signToken(user), authService.cookieOptions());

exports.register = asyncHandler(async (req, res) => {
  const user = await authService.register(req.body);
  startSession(res, user);
  ok(res, { user }, undefined, 201);
});

exports.login = asyncHandler(async (req, res) => {
  const user = await authService.login(req.body);
  startSession(res, user);
  ok(res, { user });
});

exports.logout = (_req, res) => {
  const { maxAge, ...opts } = authService.cookieOptions();
  res.clearCookie(env.cookieName, opts);
  ok(res, { message: 'Logged out' });
};

exports.me = (req, res) => ok(res, { user: req.user });

exports.updateMe = asyncHandler(async (req, res) => ok(res, { user: await authService.updateProfile(req.user, req.body) }));
