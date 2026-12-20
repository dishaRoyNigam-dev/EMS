import ApiError from '../utils/ApiError.js';
import env from '../config/env.js';

export const notFound = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

const send = (res, status, message, details) =>
  res.status(status).json({ success: false, message, ...(details && { details }) });

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  // Zod (v4 uses .issues)
  if (err.name === 'ZodError') {
    const details = (err.issues || []).map((i) => `${i.path.join('.') || 'value'}: ${i.message}`);
    return send(res, 400, details[0] ? `Validation failed — ${details[0]}` : 'Validation failed', details);
  }

  // Mongo duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'value';
    return send(res, 409, `Duplicate value for: ${field}`);
  }

  if (err.name === 'ValidationError' && err.errors) {
    const details = Object.values(err.errors).map((e) => e.message);
    return send(res, 400, 'Validation failed', details);
  }

  if (err.name === 'CastError') return send(res, 400, `Invalid ${err.path || 'id'}`);

  // Optimistic-concurrency conflict (Task.save while someone else changed it)
  if (err.name === 'VersionError') {
    return send(res, 409, 'This record was just modified by someone else. Refresh and try again.');
  }

  // multer
  if (err.name === 'MulterError') {
    const msg =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'File too large (max 10MB each)'
        : err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE'
        ? 'Too many files (max 5 per upload)'
        : err.message;
    return send(res, 400, msg);
  }

  // body-parser (bad JSON, payload too large)
  if (err.type === 'entity.parse.failed') return send(res, 400, 'Invalid JSON body');
  if (err.type === 'entity.too.large') return send(res, 413, 'Request body too large');

  const status = err.statusCode || err.status || 500;
  const isServerError = status >= 500;

  if (env.NODE_ENV !== 'test' && isServerError) {
    console.error(`[${status}] ${req.method} ${req.originalUrl} — ${err.stack || err.message}`);
  }

  // Never leak internals in production
  const message = isServerError && env.IS_PROD && !err.isOperational ? 'Internal Server Error' : err.message || 'Internal Server Error';

  return res.status(status).json({
    success: false,
    message,
    ...(err.details && { details: err.details }),
    ...(!env.IS_PROD && isServerError && { stack: err.stack }),
  });
};
