import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';

export const generateAccessToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES,
  });

// jti guarantees every refresh token is unique, even if issued within the same second
export const generateRefreshToken = (user) =>
  jwt.sign({ id: user._id, jti: crypto.randomUUID() }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES,
  });

export const verifyAccessToken = (token) => jwt.verify(token, env.JWT_ACCESS_SECRET);
export const verifyRefreshToken = (token) => jwt.verify(token, env.JWT_REFRESH_SECRET);

/** Refresh tokens are stored hashed so a DB leak can't be replayed. */
export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

export const refreshExpiryDate = (token) => {
  const { exp } = jwt.decode(token);
  return new Date(exp * 1000);
};
