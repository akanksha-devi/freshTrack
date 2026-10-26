const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

// Compared against when the email is unknown, so login timing doesn't reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('freshtrack-timing-equaliser', env.bcryptRounds);

exports.register = async ({ name, email, password }) => {
  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  try {
    return await User.create({ name, email, passwordHash });
  } catch (err) {
    if (err.code === 11000) throw new ApiError(409, 'An account with this email already exists');
    throw err;
  }
};

exports.login = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+passwordHash');
  const valid = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !valid) throw new ApiError(401, 'Invalid email or password'); // same message either way
  return user;
};

exports.signToken = (user) =>
  jwt.sign({ sub: user._id.toString() }, env.jwtSecret, { expiresIn: `${env.sessionDays}d` });

exports.cookieOptions = () => ({
  httpOnly: true, // not readable from JavaScript -> mitigates token theft via XSS
  secure: env.cookieSecure,
  sameSite: env.cookieSameSite,
  maxAge: env.sessionDays * 24 * 60 * 60 * 1000,
  path: '/',
});
