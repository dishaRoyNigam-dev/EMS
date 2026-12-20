import Attendance from '../models/Attendance.js';
import Employee from '../models/Employee.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';
import { needEmployee } from '../middlewares/authMiddleware.js';
import { getScopedEmployeeIds } from '../utils/scopeHelper.js';
import { dateStr } from '../utils/dates.js';

const hoursBetween = (a, b) => Math.round(((b - a) / 3_600_000) * 100) / 100;

// POST /api/attendance/check-in
export const checkIn = catchAsync(async (req, res) => {
  const emp = needEmployee(req);
  if (emp.status !== 'active') throw new ApiError(403, 'Inactive employees cannot check in');
  const today = dateStr();

  const existing = await Attendance.findOne({ employeeId: emp._id, date: today });
  if (existing?.checkIn) throw new ApiError(400, 'Already checked in for today');

  let att;
  try {
    att = existing
      ? Object.assign(existing, {
          checkIn: new Date(),
          ...(existing.status === 'absent' && { status: 'present' }),
          ...(req.body?.note && { note: req.body.note }),
        })
      : new Attendance({
          employeeId: emp._id,
          date: today,
          checkIn: new Date(),
          status: 'present',
          note: req.body?.note,
        });
    await att.save();
  } catch (err) {
    // double-click / two tabs: unique (employee,date) index caught it
    if (err.code === 11000) throw new ApiError(400, 'Already checked in for today');
    throw err;
  }
  res.json({ success: true, data: att, message: 'Checked in' });
});

// POST /api/attendance/check-out
export const checkOut = catchAsync(async (req, res) => {
  const emp = needEmployee(req);
  const att = await Attendance.findOne({ employeeId: emp._id, date: dateStr() });
  if (!att?.checkIn) throw new ApiError(400, 'You have not checked in today');
  if (att.checkOut) throw new ApiError(400, 'Already checked out for today');

  att.checkOut = new Date();
  att.workHours = hoursBetween(att.checkIn, att.checkOut);
  if (att.status === 'present' && att.workHours < 4) att.status = 'half-day'; // keep wfh/leave as set
  await att.save();
  res.json({ success: true, data: att, message: 'Checked out' });
});

// GET /api/attendance/today
export const getToday = catchAsync(async (req, res) => {
  const emp = needEmployee(req);
  const today = dateStr();
  const att = await Attendance.findOne({ employeeId: emp._id, date: today });
  res.json({ success: true, data: att || null, date: today });
});

// GET /api/attendance/my?month=&year=
export const myAttendance = catchAsync(async (req, res) => {
  const emp = needEmployee(req);
  const [y, m] = dateStr().split('-').map(Number);
  const month = req.query.month || m;
  const year = req.query.year || y;
  const prefix = `${year}-${String(month).padStart(2, '0')}-`;

  const records = await Attendance.find({
    employeeId: emp._id,
    date: { $gte: `${prefix}01`, $lte: `${prefix}31` },
  }).sort({ date: -1 });

  const summary = { present: 0, absent: 0, halfDay: 0, leave: 0, wfh: 0, totalHours: 0 };
  const key = { present: 'present', absent: 'absent', 'half-day': 'halfDay', leave: 'leave', wfh: 'wfh' };
  records.forEach((r) => {
    if (key[r.status]) summary[key[r.status]]++;
    summary.totalHours += r.workHours || 0;
  });
  summary.totalHours = Math.round(summary.totalHours * 100) / 100;

  res.json({ success: true, data: records, summary, month, year });
});

// GET /api/attendance — admin: all, team lead: team + self
export const listAttendance = catchAsync(async (req, res) => {
  const { page, limit, employeeId, from, to, status } = req.query;
  const and = [];

  const scoped = await getScopedEmployeeIds(req.actor);
  if (scoped) and.push({ employeeId: { $in: scoped } });
  if (employeeId) and.push({ employeeId });
  if (status) and.push({ status });
  if (from) and.push({ date: { $gte: from } });
  if (to) and.push({ date: { $lte: to } });
  const query = and.length ? { $and: and } : {};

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
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

// POST /api/attendance — admin manual mark
export const manualMark = catchAsync(async (req, res) => {
  const { employeeId, date, checkIn, checkOut, status, note } = req.body;

  if (!(await Employee.exists({ _id: employeeId }))) throw new ApiError(404, 'Employee not found');
  if (await Attendance.exists({ employeeId, date })) {
    throw new ApiError(409, 'Attendance already marked for this date');
  }

  const data = { employeeId, date, status, note, markedBy: req.user._id };
  if (checkIn) data.checkIn = new Date(checkIn);
  if (checkOut) data.checkOut = new Date(checkOut);
  if (data.checkIn && data.checkOut) {
    if (data.checkOut <= data.checkIn) throw new ApiError(400, 'Check-out must be after check-in');
    data.workHours = hoursBetween(data.checkIn, data.checkOut);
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
    if (att.checkOut <= att.checkIn) throw new ApiError(400, 'Check-out must be after check-in');
    att.workHours = hoursBetween(att.checkIn, att.checkOut);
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
