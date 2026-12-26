import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Session from '../models/Session.js';
import Employee from '../models/Employee.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';
import env from '../config/env.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  hashToken,
  refreshExpiryDate,
} from '../utils/token.js';

const REFRESH_COOKIE = 'refreshToken';
const MAX_SESSIONS = 5;

const cookieOptions = () => ({
  httpOnly: true,
  secure: env.NODE_ENV === 'production',        // production mein true
  sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',  // production mein 'none'
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
});

const setRefreshCookie = (res, token) =>
  res.cookie(REFRESH_COOKIE, token, { ...cookieOptions(), expires: refreshExpiryDate(token) });

// Constant-time-ish login: always run one bcrypt compare, even for unknown emails
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

const buildUserPayload = async (user) => {
  const employee = await Employee.findOne({ userId: user._id });
  return {
    id: user._id,
    email: user.email,
    role: user.role,
    employee: employee
      ? {
        id: employee._id,
        employeeId: employee.employeeId,
        firstName: employee.firstName,
        lastName: employee.lastName,
        designation: employee.designation,
        teamLeadId: employee.teamLeadId || null,
      }
      : null,
  };
};

/** Store a hashed session; keep only the newest MAX_SESSIONS per user. */
const addSession = async (userId, token) => {
  await Session.create({ userId, tokenHash: hashToken(token), expiresAt: refreshExpiryDate(token) });
  const stale = await Session.find({ userId }).sort({ createdAt: -1 }).skip(MAX_SESSIONS).select('_id').lean();
  if (stale.length) await Session.deleteMany({ _id: { $in: stale.map((x) => x._id) } });
  await User.updateOne({ _id: userId }, { lastLogin: new Date() });
};

// POST /api/auth/login
export const login = catchAsync(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  const ok = await (user ? user.comparePassword(password) : bcrypt.compare(password, DUMMY_HASH));
  if (!user || !ok) throw new ApiError(401, 'Invalid email or password');
  if (!user.isActive) throw new ApiError(403, 'Account is deactivated. Contact admin.');

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  await addSession(user._id, refreshToken);
  setRefreshCookie(res, refreshToken);

  res.json({ success: true, accessToken, user: await buildUserPayload(user) });
});

// POST /api/auth/refresh — rotates the refresh token (one-time use)
export const refresh = catchAsync(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (!token) throw new ApiError(401, 'No refresh token');

  let decoded;
  try {
    decoded = verifyRefreshToken(token);
  } catch {
    res.clearCookie(REFRESH_COOKIE, cookieOptions());
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const user = await User.findById(decoded.id);
  if (!user) throw new ApiError(401, 'Invalid refresh token');
  if (!user.isActive) throw new ApiError(403, 'Account is deactivated');

  // Atomic consume: findOneAndDelete lets exactly ONE concurrent request win
  const consumed = await Session.findOneAndDelete({
    userId: user._id,
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  });
  if (!consumed) {
    res.clearCookie(REFRESH_COOKIE, cookieOptions());
    throw new ApiError(401, 'Refresh token is no longer valid');
  }

  const newRefresh = generateRefreshToken(user);
  await addSession(user._id, newRefresh);

  setRefreshCookie(res, newRefresh);
  res.json({
    success: true,
    accessToken: generateAccessToken(user),
    user: await buildUserPayload(user),
  });
});

// POST /api/auth/logout
export const logout = catchAsync(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (token) {
    await Session.deleteOne({ tokenHash: hashToken(token) });
  }
  res.clearCookie(REFRESH_COOKIE, cookieOptions());
  res.json({ success: true, message: 'Logged out' });
});

// GET /api/auth/me
export const me = catchAsync(async (req, res) => {
  res.json({ success: true, user: await buildUserPayload(req.user) });
});

// PATCH /api/auth/change-password
export const changePassword = catchAsync(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    throw new ApiError(400, 'Current password is incorrect');
  }

  user.password = newPassword; // hashed in pre-save, also stamps passwordChangedAt
  await user.save();
  await Session.deleteMany({ userId: user._id }); // sign out every other device

  // Keep this device logged in with a fresh session
  const refreshToken = generateRefreshToken(user);
  await addSession(user._id, refreshToken);
  setRefreshCookie(res, refreshToken);

  res.json({
    success: true,
    message: 'Password changed. Other devices were signed out.',
    accessToken: generateAccessToken(user),
  });
});
