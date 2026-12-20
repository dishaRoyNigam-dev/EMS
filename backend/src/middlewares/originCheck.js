import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF defence-in-depth for the cookie-based refresh flow:
 * browsers always send Origin on cross-site state-changing requests,
 * so reject any that doesn't come from an allowed frontend.
 * (Non-browser clients send no Origin and authenticate with Bearer tokens.)
 */
const originCheck = (req, res, next) => {
  if (SAFE.has(req.method)) return next();
  const origin = req.headers.origin;
  if (origin && !env.CLIENT_URLS.includes(origin.replace(/\/$/, ''))) {
    return next(new ApiError(403, 'Origin not allowed'));
  }
  next();
};

export default originCheck;
