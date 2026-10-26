const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// Authentication: verifies the httpOnly session cookie and loads the user from the DB.
exports.protect = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[env.cookieName];
  if (!token) throw new ApiError(401, 'Authentication required');

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new ApiError(401, 'Session is invalid or has expired');
  }

  const user = await User.findById(payload.sub);
  if (!user) throw new ApiError(401, 'Session is invalid or has expired');
  req.user = user;
  next();
});
