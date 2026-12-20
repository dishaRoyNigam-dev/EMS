import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';
import User from '../models/User.js';
import Employee from '../models/Employee.js';
import { verifyAccessToken } from '../utils/token.js';
import { makeActor } from '../utils/permissions.js';

export const protect = catchAsync(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    throw new ApiError(401, 'Not authorized, no token');
  }

  let decoded;
  try {
    decoded = verifyAccessToken(authHeader.split(' ')[1]);
  } catch (err) {
    throw new ApiError(401, err.name === 'TokenExpiredError' ? 'Access token expired' : 'Invalid token');
  }

  const user = await User.findById(decoded.id);
  if (!user || !user.isActive) {
    throw new ApiError(401, 'User not found or inactive');
  }

  // Tokens issued before a password change are no longer valid
  if (user.passwordChangedAt && decoded.iat * 1000 < user.passwordChangedAt.getTime() - 1000) {
    throw new ApiError(401, 'Password changed, please log in again');
  }

  const employee = await Employee.findOne({ userId: user._id }).select(
    'employeeId firstName lastName email teamLeadId departmentId status'
  );

  req.user = user;
  req.employee = employee; // may be null for a user without profile
  req.actor = makeActor(user, employee);
  next();
});

export const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) throw new ApiError(401, 'Not authenticated');
    if (!roles.includes(req.user.role)) {
      throw new ApiError(403, 'You do not have permission to perform this action');
    }
    next();
  };

/** Controllers that act "as an employee" call this to get the profile or a clean 404. */
export const needEmployee = (req) => {
  if (!req.employee) throw new ApiError(404, 'Employee profile not found');
  return req.employee;
};
