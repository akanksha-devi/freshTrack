require('dotenv').config();

const required = ['MONGODB_URI', 'JWT_SECRET'];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}
if (process.env.JWT_SECRET.length < 16) {
  console.error('JWT_SECRET must be at least 16 characters.');
  process.exit(1);
}

const sameSite = (process.env.COOKIE_SAMESITE || 'lax').toLowerCase();
const nodeEnv = process.env.NODE_ENV || 'development';

module.exports = {
  nodeEnv,
  isProd: nodeEnv === 'production',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  sessionDays: Number(process.env.SESSION_DAYS) || 7,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  cookieName: 'freshtrack_session',
  cookieSameSite: sameSite,
  cookieSecure: nodeEnv === 'production' || sameSite === 'none',
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 12,
};
