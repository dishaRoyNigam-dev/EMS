import Leave from '../models/Leave.js';
import LeaveBalance from '../models/LeaveBalance.js';
import Employee from '../models/Employee.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';

const getMyEmployee = async (userId) => {
  const emp = await Employee.findOne({ userId });
  if (!emp) throw new ApiError(404, 'Employee profile not found');
  return emp;
};

// Count working days between dates (excludes Sat/Sun)
const calcTotalDays = (start, end) => {
  const s = new Date(start);
  const e = new Date(end);
  if (e < s) throw new ApiError(400, 'End date must be after start date');
  let days = 0;
  const cur = new Date(s);
  while (cur <= e) {
    const d = cur.getDay();
    if (d !== 0 && d !== 6) days++;
    cur.setDate(cur.getDate() + 1);
  }
  if (days === 0) throw new ApiError(400, 'Selected range has no working days');
  return days;
};

const getOrCreateBalance = async (employeeId, year) => {
  let bal = await LeaveBalance.findOne({ employeeId, year });
  if (!bal) {
    bal = await LeaveBalance.create({ employeeId, year });
  }
  return bal;
};

// POST /api/leaves — employee apply
export const applyLeave = catchAsync(async (req, res) => {
  const emp = await getMyEmployee(req.user._id);
  const { leaveType, startDate, endDate, reason } = req.body;

  const start = new Date(startDate);
  const end = new Date(endDate);
  if (end < start) throw new ApiError(400, 'End date must be after start date');

  const totalDays = calcTotalDays(start, end);
  const year = start.getFullYear();

  // Overlap check (pending/approved)
  const overlapping = await Leave.findOne({
    employeeId: emp._id,
    status: { $in: ['pending', 'approved'] },
    $or: [
      { startDate: { $lte: end }, endDate: { $gte: start } },
    ],
  });
  if (overlapping) {
    throw new ApiError(409, 'You already have a leave request overlapping these dates');
  }

  // Balance check + reserve
  const bal = await getOrCreateBalance(emp._id, year);
  if (bal[leaveType].remaining < totalDays) {
    throw new ApiError(
      400,
      `Insufficient ${leaveType} leave balance. Available: ${bal[leaveType].remaining}, requested: ${totalDays}`
    );
  }

  bal[leaveType].used += totalDays;
  bal[leaveType].remaining -= totalDays;
  await bal.save();

  const leave = await Leave.create({
    employeeId: emp._id,
    leaveType,
    startDate: start,
    endDate: end,
    totalDays,
    reason,
  });

  res.status(201).json({ success: true, data: leave });
});

// GET /api/leaves/my
export const myLeaves = catchAsync(async (req, res) => {
  const emp = await getMyEmployee(req.user._id);
  const leaves = await Leave.find({ employeeId: emp._id })
    .populate('reviewedBy', 'firstName lastName')
    .sort({ createdAt: -1 });
  res.json({ success: true, data: leaves });
});

// GET /api/leaves/my/balance
export const myBalance = catchAsync(async (req, res) => {
  const emp = await getMyEmployee(req.user._id);
  const year = Number(req.query.year) || new Date().getFullYear();
  const bal = await getOrCreateBalance(emp._id, year);
  res.json({ success: true, data: bal, year });
});

// PATCH /api/leaves/:id/cancel — employee cancel pending
export const cancelLeave = catchAsync(async (req, res) => {
  const emp = await getMyEmployee(req.user._id);
  const leave = await Leave.findById(req.params.id);
  if (!leave) throw new ApiError(404, 'Leave not found');

  if (leave.employeeId.toString() !== emp._id.toString()) {
    throw new ApiError(403, 'Not your leave request');
  }
  if (leave.status !== 'pending') {
    throw new ApiError(400, 'Only pending leaves can be cancelled');
  }

  // Refund balance
  const year = new Date(leave.startDate).getFullYear();
  const bal = await getOrCreateBalance(emp._id, year);
  bal[leave.leaveType].used -= leave.totalDays;
  bal[leave.leaveType].remaining += leave.totalDays;
  await bal.save();

  leave.status = 'cancelled';
  await leave.save();

  res.json({ success: true, data: leave, message: 'Leave cancelled' });
});

// GET /api/leaves — admin list
export const listLeaves = catchAsync(async (req, res) => {
  const { page, limit, status, leaveType, employeeId } = req.query;
  const query = {};
  if (status) query.status = status;
  if (leaveType) query.leaveType = leaveType;
  if (employeeId) query.employeeId = employeeId;

  const [items, total] = await Promise.all([
    Leave.find(query)
      .populate('employeeId', 'firstName lastName employeeId email')
      .populate('reviewedBy', 'firstName lastName')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Leave.countDocuments(query),
  ]);

  res.json({
    success: true,
    data: items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

// PATCH /api/leaves/:id/review — admin approve/reject
export const reviewLeave = catchAsync(async (req, res) => {
  const { action, reviewNote } = req.body;
  const leave = await Leave.findById(req.params.id);
  if (!leave) throw new ApiError(404, 'Leave not found');

  if (leave.status !== 'pending') {
    throw new ApiError(400, 'Only pending leaves can be reviewed');
  }

  const reviewerEmp = await Employee.findOne({ userId: req.user._id });

  if (action === 'reject') {
    // Refund balance
    const year = new Date(leave.startDate).getFullYear();
    const bal = await getOrCreateBalance(leave.employeeId, year);
    bal[leave.leaveType].used -= leave.totalDays;
    bal[leave.leaveType].remaining += leave.totalDays;
    await bal.save();
  }

  leave.status = action === 'approve' ? 'approved' : 'rejected';
  leave.reviewedBy = reviewerEmp?._id;
  leave.reviewNote = reviewNote;
  leave.reviewedAt = new Date();
  await leave.save();

  const populated = await Leave.findById(leave._id)
    .populate('employeeId', 'firstName lastName employeeId')
    .populate('reviewedBy', 'firstName lastName');

  res.json({ success: true, data: populated });
});

// GET /api/leaves/balance/:employeeId
export const getEmployeeBalance = catchAsync(async (req, res) => {
  const year = Number(req.query.year) || new Date().getFullYear();
  const bal = await getOrCreateBalance(req.params.employeeId, year);
  res.json({ success: true, data: bal, year });
});

// PUT /api/leaves/balance/:employeeId — admin edit
export const updateEmployeeBalance = catchAsync(async (req, res) => {
  const year = Number(req.body.year) || new Date().getFullYear();
  const updates = req.body.balances || {}; // { casual: { total }, sick: { total }, ... }

  const bal = await getOrCreateBalance(req.params.employeeId, year);

  for (const type of ['casual', 'sick', 'earned', 'unpaid']) {
    if (updates[type]?.total !== undefined) {
      const newTotal = updates[type].total;
      bal[type].total = newTotal;
      bal[type].remaining = newTotal - bal[type].used;
    }
  }
  await bal.save();

  res.json({ success: true, data: bal });
});