const rateLimit = require('express-rate-limit');

const make = (windowMs, limit, message) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, error: { message } },
  });

exports.apiLimiter = make(15 * 60 * 1000, 600, 'Too many requests, please slow down.');
exports.authLimiter = make(15 * 60 * 1000, 20, 'Too many authentication attempts. Try again in 15 minutes.');
