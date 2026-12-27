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
const REFRESH_GRACE_MS = 30 * 1000; // 30s grace for StrictMode / multi-tab

const cookieOptions = () => ({
  httpOnly: true,
  secure: env.IS_PROD || env.COOKIE_SAMESITE === 'none',
  sameSite: env.COOKIE_SAMESITE,
  path: '/api/auth',
});

const setRefreshCookie = (res, token) =>
  res.cookie(REFRESH_COOKIE, token, {
    ...cookieOptions(),
    expires: refreshExpiryDate(token),
  });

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
  await Session.create({
    userId,
    tokenHash: hashToken(token),
    expiresAt: refreshExpiryDate(token),
  });

  const stale = await Session.find({ userId })
    .sort({ createdAt: -1 })
    .skip(MAX_SESSIONS)
    .select('_id')
    .lean();

  if (stale.length) {
    await Session.deleteMany({ _id: { $in: stale.map((x) => x._id) } });
  }

  await User.updateOne({ _id: userId }, { lastLogin: new Date() });
};

// POST /api/auth/login
export const login = catchAsync(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  const ok = await (user
    ? user.comparePassword(password)
    : bcrypt.compare(password, DUMMY_HASH));

  if (!user || !ok) throw new ApiError(401, 'Invalid email or password');
  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Contact admin.');
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  await addSession(user._id, refreshToken);
  setRefreshCookie(res, refreshToken);

  res.json({
    success: true,
    accessToken,
    user: await buildUserPayload(user),
  });
});

// POST /api/auth/refresh
// Session-based rotation with 30s grace window:
// - Matches current tokenHash OR previousTokenHash (within grace)
// - Atomic rotation via findOneAndUpdate to guard concurrent requests
export const refresh = catchAsync(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (!token) throw new ApiError(401, 'No refresh token');

  let decoded;
  try {
    decoded = verifyRefreshToken(token);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const tokenHash = hashToken(token);
  const now = new Date();

  // 1. Look up session matching current token OR previous (grace) token
  const session = await Session.findOne({
    userId: decoded.id,
    $or: [
      { tokenHash },
      {
        previousTokenHash: tokenHash,
        previousTokenExpiresAt: { $gt: now },
      },
    ],
  });

  if (!session) {
    // Neither current nor in grace window -> invalid / reused / tampered
    throw new ApiError(401, 'Refresh token mismatch');
  }

  const user = await User.findById(decoded.id);
  if (!user || !user.isActive) {
    throw new ApiError(403, 'Account is deactivated');
  }

  // 2. If this is the current token, attempt atomic rotation
  if (session.tokenHash === tokenHash) {
    const newRefreshToken = generateRefreshToken(user);
    const newTokenHash = hashToken(newRefreshToken);

    const updated = await Session.findOneAndUpdate(
      { _id: session._id, tokenHash }, // atomic guard against race
      {
        $set: {
          previousTokenHash: tokenHash,
          previousTokenExpiresAt: new Date(now.getTime() + REFRESH_GRACE_MS),
          tokenHash: newTokenHash,
          expiresAt: refreshExpiryDate(newRefreshToken),
        },
      },
      { new: true }
    );

    if (updated) {
      // We won the race — rotate cookie
      setRefreshCookie(res, newRefreshToken);
    } else {
      // Lost the race: a concurrent request already rotated this exact token.
      // Re-check whether our token is now the grace token.
      const freshSession = await Session.findById(session._id);
      const inGrace =
        freshSession &&
        freshSession.previousTokenHash === tokenHash &&
        freshSession.previousTokenExpiresAt > now;

      if (!inGrace) {
        throw new ApiError(401, 'Refresh token mismatch');
      }
      // Grace match — do NOT rotate again, do NOT overwrite cookie
    }
  }
  // Else: session matched previousTokenHash within grace — grace match.
  // Do NOT rotate again; just issue a new access token.

  const accessToken = generateAccessToken(user);
  res.json({
    success: true,
    accessToken,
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

  user.password = newPassword; // hashed in pre-save, stamps passwordChangedAt
  await user.save();

  // Sign out every other device
  await Session.deleteMany({ userId: user._id });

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