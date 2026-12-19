import Attendance from '../models/Attendance.js';
import Employee from '../models/Employee.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';

// Server-local date as YYYY-MM-DD
const getDateString = (d = new Date()) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getMyEmployee = async (userId) => {
  const emp = await Employee.findOne({ userId });
  if (!emp) throw new ApiError(404, 'Employee profile not found');
  return emp;
};

// POST /api/attendance/check-in
export const checkIn = catchAsync(async (req, res) => {
  const emp = await getMyEmployee(req.user._id);
  const today = getDateString();

  let att = await Attendance.findOne({ employeeId: emp._id, date: today });

  if (att && att.checkIn) {
    throw new ApiError(400, 'Already checked in for today');
  }

  if (!att) {
    att = await Attendance.create({
      employeeId: emp._id,
      date: today,
      checkIn: new Date(),
      status: 'present',
      note: req.body?.note,
    });
  } else {
    att.checkIn = new Date();
    if (req.body?.note) att.note = req.body.note;
    await att.save();
  }

  res.json({ success: true, data: att, message: 'Checked in' });
});

// POST /api/attendance/check-out
export const checkOut = catchAsync(async (req, res) => {
  const emp = await getMyEmployee(req.user._id);
  const today = getDateString();

  const att = await Attendance.findOne({ employeeId: emp._id, date: today });
  if (!att || !att.checkIn) {
    throw new ApiError(400, 'You have not checked in today');
  }
  if (att.checkOut) {
    throw new ApiError(400, 'Already checked out for today');
  }

  att.checkOut = new Date();
  const ms = att.checkOut - att.checkIn;
  att.workHours = Math.round((ms / (1000 * 60 * 60)) * 100) / 100;

  // Auto status based on hours
  att.status = att.workHours < 4 ? 'half-day' : 'present';

  await att.save();
  res.json({ success: true, data: att, message: 'Checked out' });
});

// GET /api/attendance/today
export const getToday = catchAsync(async (req, res) => {
  const emp = await getMyEmployee(req.user._id);
  const today = getDateString();
  const att = await Attendance.findOne({ employeeId: emp._id, date: today });
  res.json({ success: true, data: att || null, date: today });
});

// GET /api/attendance/my?month=&year=
export const myAttendance = catchAsync(async (req, res) => {
  const emp = await getMyEmployee(req.user._id);
  const now = new Date();
  const month = req.query.month || now.getMonth() + 1;
  const year = req.query.year || now.getFullYear();
  const prefix = `${year}-${String(month).padStart(2, '0')}`;

  const records = await Attendance.find({
    employeeId: emp._id,
    date: { $regex: `^${prefix}` },
  }).sort({ date: -1 });

  const summary = {
    present: 0,
    absent: 0,
    halfDay: 0,
    leave: 0,
    wfh: 0,
    totalHours: 0,
  };
  records.forEach((r) => {
    if (r.status === 'present') summary.present++;
    else if (r.status === 'absent') summary.absent++;
    else if (r.status === 'half-day') summary.halfDay++;
    else if (r.status === 'leave') summary.leave++;
    else if (r.status === 'wfh') summary.wfh++;
    summary.totalHours += r.workHours || 0;
  });
  summary.totalHours = Math.round(summary.totalHours * 100) / 100;

  res.json({ success: true, data: records, summary, month, year });
});

// GET /api/attendance — admin list
export const listAttendance = catchAsync(async (req, res) => {
  const { page, limit, employeeId, from, to, status } = req.query;
  const query = {};
  if (employeeId) query.employeeId = employeeId;
  if (status) query.status = status;
  if (from || to) {
    query.date = {};
    if (from) query.date.$gte = from;
    if (to) query.date.$lte = to;
  }

  const [items, total] = await Promise.all([
    Attendance.find(query)
      .populate('employeeId', 'firstName lastName employeeId email')
      .sort({ date: -1, checkIn: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Attendance.countDocuments(query),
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

// POST /api/attendance — admin manual mark
export const manualMark = catchAsync(async (req, res) => {
  const { employeeId, date, checkIn, checkOut, status, note } = req.body;

  const emp = await Employee.findById(employeeId);
  if (!emp) throw new ApiError(404, 'Employee not found');

  const existing = await Attendance.findOne({ employeeId, date });
  if (existing) {
    throw new ApiError(409, 'Attendance already marked for this date');
  }

  const data = {
    employeeId,
    date,
    status,
    note,
    markedBy: req.user._id,
  };
  if (checkIn) data.checkIn = new Date(checkIn);
  if (checkOut) data.checkOut = new Date(checkOut);
  if (data.checkIn && data.checkOut) {
    data.workHours =
      Math.round(((data.checkOut - data.checkIn) / (1000 * 60 * 60)) * 100) /
      100;
  }

  const att = await Attendance.create(data);
  res.status(201).json({ success: true, data: att });
});

// PUT /api/attendance/:id — admin edit
export const updateAttendance = catchAsync(async (req, res) => {
  const att = await Attendance.findById(req.params.id);
  if (!att) throw new ApiError(404, 'Attendance record not found');

  const { checkIn, checkOut, status, note } = req.body;
  if (checkIn !== undefined) att.checkIn = checkIn ? new Date(checkIn) : null;
  if (checkOut !== undefined) att.checkOut = checkOut ? new Date(checkOut) : null;
  if (status) att.status = status;
  if (note !== undefined) att.note = note;

  if (att.checkIn && att.checkOut) {
    att.workHours =
      Math.round(((att.checkOut - att.checkIn) / (1000 * 60 * 60)) * 100) / 100;
  } else {
    att.workHours = 0;
  }

  await att.save();
  res.json({ success: true, data: att });
});

// DELETE /api/attendance/:id — admin
export const deleteAttendance = catchAsync(async (req, res) => {
  const att = await Attendance.findByIdAndDelete(req.params.id);
  if (!att) throw new ApiError(404, 'Attendance record not found');
  res.json({ success: true, message: 'Deleted' });
});