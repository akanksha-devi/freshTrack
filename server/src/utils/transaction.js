const mongoose = require('mongoose');

const isUnsupported = (err) =>
  err && (err.code === 20 || /replica set|Transaction numbers/i.test(err.message || ''));

/**
 * Runs fn(session) inside a MongoDB transaction when the deployment supports it
 * (Atlas / replica sets). On a standalone local mongod, falls back to fn(null);
 * callers must therefore keep each write individually safe (e.g. conditional updates).
 */
async function runInTransaction(fn) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } catch (err) {
    if (isUnsupported(err)) return fn(null);
    throw err;
  } finally {
    session.endSession();
  }
}

module.exports = { runInTransaction };
