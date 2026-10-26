const ApiError = require('../utils/ApiError');

/**
 * validate({ params, query, body }) with zod schemas.
 * Parsed (coerced, trimmed, unknown-keys-stripped) values replace the raw input,
 * so handlers only ever see validated data. Parsed query lands in req.validatedQuery.
 */
module.exports = (schemas) => (req, _res, next) => {
  for (const part of ['params', 'query', 'body']) {
    if (!schemas[part]) continue;
    const result = schemas[part].safeParse(req[part] ?? {});
    if (!result.success) {
      const details = result.error.issues.map((i) => ({ field: i.path.join('.') || part, message: i.message }));
      return next(new ApiError(400, 'Validation failed', details));
    }
    if (part === 'query') req.validatedQuery = result.data;
    else req[part] = result.data;
  }
  next();
};
