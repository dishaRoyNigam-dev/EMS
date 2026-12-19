import User from '../models/User.js';
import Employee from '../models/Employee.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';
import env from '../config/env.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from '../utils/token.js';

const REFRESH_COOKIE = 'refreshToken';
const REFRESH_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days

const cookieOptions = () => ({
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge: REFRESH_MAX_AGE,
  path: '/',
});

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
        }
      : null,
  };
};

// POST /api/auth/login
export const login = catchAsync(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Contact admin.');
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  user.refreshToken = refreshToken;
  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions());

  res.json({
    success: true,
    accessToken,
    user: await buildUserPayload(user),
  });
});

// POST /api/auth/refresh
export const refresh = catchAsync(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (!token) throw new ApiError(401, 'No refresh token');

  let decoded;
  try {
    decoded = verifyRefreshToken(token);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const user = await User.findById(decoded.id).select('+refreshToken');
  if (!user || user.refreshToken !== token) {
    // Token reuse or mismatch — possible theft
    throw new ApiError(401, 'Refresh token mismatch');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated');
  }

  // Rotate
  const accessToken = generateAccessToken(user);
  const newRefreshToken = generateRefreshToken(user);
  user.refreshToken = newRefreshToken;
  await user.save({ validateBeforeSave: false });

  res.cookie(REFRESH_COOKIE, newRefreshToken, cookieOptions());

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
    try {
      const decoded = verifyRefreshToken(token);
      await User.findByIdAndUpdate(decoded.id, { refreshToken: null });
    } catch {
      /* ignore — cookie may be expired */
    }
  }

  res.clearCookie(REFRESH_COOKIE, { ...cookieOptions(), maxAge: 0 });
  res.json({ success: true, message: 'Logged out' });
});

// GET /api/auth/me
export const me = catchAsync(async (req, res) => {
  res.json({
    success: true,
    user: await buildUserPayload(req.user),
  });
});