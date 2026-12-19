import mongoose from 'mongoose';
import User from '../models/User.js';
import Employee from '../models/Employee.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';
import { getScopedEmployeeIds } from '../utils/scopeHelper.js';

// POST /api/employees — atomic user + employee create
export const createEmployee = catchAsync(async (req, res) => {
  // Extra role check (defense in depth — route guard bhi hai)
  if (req.user.role !== 'admin') {
    throw new ApiError(403, 'Only admin can create employees');
  }

  const { email, password, role, ...empData } = req.body;

  // Pre-checks
  const [existingUser, existingEmpId] = await Promise.all([
    User.findOne({ email: email.toLowerCase() }),
    Employee.findOne({ employeeId: empData.employeeId }),
  ]);
  if (existingUser) throw new ApiError(409, 'Email already registered');
  if (existingEmpId) throw new ApiError(409, 'Employee ID already exists');

  // Validate teamLeadId if provided
  if (empData.teamLeadId) {
    const lead = await Employee.findById(empData.teamLeadId);
    if (!lead) throw new ApiError(400, 'Invalid team lead');
  }

  // Use a session for atomicity (works on replica set / Atlas)
  const session = await mongoose.startSession();
  let createdUser, createdEmp;
  try {
    await session.withTransaction(async () => {
      [createdUser] = await User.create(
        [{ email, password, role: role || 'employee' }],
        { session }
      );
      [createdEmp] = await Employee.create(
        [
          {
            ...empData,
            email: email.toLowerCase(),
            userId: createdUser._id,
          },
        ],
        { session }
      );
    });
  } catch (err) {
    await session.endSession();
    throw err;
  }
  await session.endSession();

  // Populate for response
  const emp = await Employee.findById(createdEmp._id)
    .populate('departmentId', 'name')
    .populate('teamLeadId', 'firstName lastName employeeId');

  res.status(201).json({
    success: true,
    data: { ...emp.toObject(), role: createdUser.role },
  });
});

// GET /api/employees — list with pagination, search, filters
export const listEmployees = catchAsync(async (req, res) => {
  const { page, limit, search, departmentId, status, role } = req.query;

  // 🔒 Team scope — team_lead sees only own team + self, admin sees all
  const scopedIds = await getScopedEmployeeIds(req.user);

  // Build employee query
  const empQuery = {};
  if (scopedIds) empQuery._id = { $in: scopedIds };  // ← RESTRICT
  if (departmentId) empQuery.departmentId = departmentId;
  if (status) empQuery.status = status;
  if (search) {
    empQuery.$or = [
      { firstName: { $regex: search, $options: 'i' } },
      { lastName: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { employeeId: { $regex: search, $options: 'i' } },
      { designation: { $regex: search, $options: 'i' } },
    ];
  }

  // If role filter, pre-filter user IDs
  let userIds = null;
  if (role) {
    const users = await User.find({ role }).select('_id');
    userIds = users.map((u) => u._id);
    empQuery.userId = { $in: userIds };
  }

  const [items, total] = await Promise.all([
    Employee.find(empQuery)
      .populate('departmentId', 'name')
      .populate('teamLeadId', 'firstName lastName employeeId')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Employee.countDocuments(empQuery),
  ]);

  // Attach roles from users
  const empUserIds = items.map((e) => e.userId);
  const users = await User.find({ _id: { $in: empUserIds } }).select(
    '_id role isActive lastLogin'
  );
  const userMap = users.reduce((acc, u) => {
    acc[u._id.toString()] = u;
    return acc;
  }, {});

  const data = items.map((e) => ({
    ...e.toObject(),
    role: userMap[e.userId.toString()]?.role || 'employee',
    isActive: userMap[e.userId.toString()]?.isActive ?? true,
    lastLogin: userMap[e.userId.toString()]?.lastLogin || null,
  }));

  res.json({
    success: true,
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

// GET /api/employees/:id
export const getEmployee = catchAsync(async (req, res) => {
  // 🔒 Team scope check — team_lead cannot view outside their team
  const scopedIds = await getScopedEmployeeIds(req.user);
  if (scopedIds && !scopedIds.some((id) => id.toString() === req.params.id)) {
    throw new ApiError(403, 'Not authorized to view this employee');
  }

  const emp = await Employee.findById(req.params.id)
    .populate('departmentId', 'name description')
    .populate('teamLeadId', 'firstName lastName employeeId designation');
  if (!emp) throw new ApiError(404, 'Employee not found');

  const user = await User.findById(emp.userId).select('role isActive lastLogin');

  res.json({
    success: true,
    data: {
      ...emp.toObject(),
      role: user?.role || 'employee',
      isActive: user?.isActive ?? true,
      lastLogin: user?.lastLogin || null,
    },
  });
});

// PUT /api/employees/:id
export const updateEmployee = catchAsync(async (req, res) => {
  if (req.user.role !== 'admin') {
    throw new ApiError(403, 'Only admin can update employees');
  }

  const emp = await Employee.findById(req.params.id);
  if (!emp) throw new ApiError(404, 'Employee not found');

  const { role, ...updates } = req.body;

  // Never allow changing employeeId or email via this endpoint
  delete updates.employeeId;
  delete updates.email;
  delete updates.userId;

  // Validate teamLeadId if provided
  if (updates.teamLeadId) {
    const lead = await Employee.findById(updates.teamLeadId);
    if (!lead) throw new ApiError(400, 'Invalid team lead');
  }

  Object.assign(emp, updates);
  await emp.save();

  if (role) {
    await User.findByIdAndUpdate(emp.userId, { role });
  }

  const updated = await Employee.findById(emp._id)
    .populate('departmentId', 'name')
    .populate('teamLeadId', 'firstName lastName employeeId');

  const user = await User.findById(emp.userId).select('role isActive');

  res.json({
    success: true,
    data: {
      ...updated.toObject(),
      role: user?.role || 'employee',
      isActive: user?.isActive ?? true,
    },
  });
});

// PATCH /api/employees/:id/status — activate/deactivate user login
export const updateEmployeeStatus = catchAsync(async (req, res) => {
  if (req.user.role !== 'admin') {
    throw new ApiError(403, 'Only admin can change employee status');
  }

  const { isActive } = req.body;
  if (typeof isActive !== 'boolean') {
    throw new ApiError(400, 'isActive must be boolean');
  }

  const emp = await Employee.findById(req.params.id);
  if (!emp) throw new ApiError(404, 'Employee not found');

  // Prevent self-deactivation
  if (emp.userId.toString() === req.user._id.toString() && isActive === false) {
    throw new ApiError(400, 'You cannot deactivate your own account');
  }

  await User.findByIdAndUpdate(emp.userId, { isActive });

  res.json({
    success: true,
    message: isActive ? 'Employee activated' : 'Employee deactivated',
  });
});

// DELETE /api/employees/:id — soft delete (set status=terminated + deactivate user)
export const deleteEmployee = catchAsync(async (req, res) => {
  if (req.user.role !== 'admin') {
    throw new ApiError(403, 'Only admin can delete employees');
  }

  const emp = await Employee.findById(req.params.id);
  if (!emp) throw new ApiError(404, 'Employee not found');

  if (emp.userId.toString() === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot delete your own account');
  }

  emp.status = 'terminated';
  await emp.save();
  await User.findByIdAndUpdate(emp.userId, { isActive: false, refreshToken: null });

  res.json({ success: true, message: 'Employee terminated & deactivated' });
});

// GET /api/employees/directory — all active employees (any auth user)
export const getDirectory = catchAsync(async (req, res) => {
  const employees = await Employee.find({ status: 'active' })
    .select('firstName lastName email phone designation departmentId profilePic employeeId')
    .populate('departmentId', 'name')
    .sort({ firstName: 1 });
  res.json({ success: true, data: employees });
});

// GET /api/employees/salary/my — employee views own salary
export const getMySalary = catchAsync(async (req, res) => {
  const emp = await Employee.findOne({ userId: req.user._id }).select(
    'firstName lastName employeeId designation salary bankDetails'
  );
  if (!emp) throw new ApiError(404, 'Employee profile not found');
  res.json({ success: true, data: emp });
});

// GET /api/employees/salary — admin/team_lead lists salaries
export const listSalaries = catchAsync(async (req, res) => {
  // 🔒 Team scope
  const scopedIds = await getScopedEmployeeIds(req.user);

  const filter = { status: 'active' };
  if (scopedIds) filter._id = { $in: scopedIds };  // ← RESTRICT

  const employees = await Employee.find(filter)
    .select('firstName lastName employeeId designation salary departmentId')
    .populate('departmentId', 'name')
    .sort({ firstName: 1 });
  res.json({ success: true, data: employees });
});