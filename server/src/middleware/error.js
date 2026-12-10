const ApiError = require('../utils/ApiError');

exports.notFound = (req, _res, next) =>
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));

// Centralised error handler. Never leaks stack traces, tokens or DB internals to clients.
// eslint-disable-next-line no-unused-vars
exports.errorHandler = (err, _req, res, _next) => {
  let status = 500;
  let message = 'Internal server error';
  let details;
  let code;

  if (err instanceof ApiError) {
    status = err.status; message = err.message; details = err.details; code = err.errorCode;
  } else if (err.name === 'ValidationError') {
    status = 400; message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.name === 'CastError') {
    status = 400; message = `Invalid value for ${err.path}`;
  } else if (err.code === 11000) {
    status = 409; message = 'A record with this value already exists';
  } else if (err.type === 'entity.parse.failed') {
    status = 400; message = 'Malformed JSON body';
  } else if (err.type === 'entity.too.large') {
    status = 413; message = 'Request body too large';
  }

  if (status >= 500) console.error(err); // logged server-side only

  res.status(status).json({
    success: false,
    error: { message, ...(code && { code }), ...(details && { details }) },
  });
};
