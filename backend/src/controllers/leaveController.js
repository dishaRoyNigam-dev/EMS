import Leave from '../models/Leave.js';
import LeaveBalance from '../models/LeaveBalance.js';
import Employee from '../models/Employee.js';
import Holiday from '../models/Holiday.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';
import { needEmployee } from '../middlewares/authMiddleware.js';
import { getSettings } from '../services/settingsService.js';
import { getScopedEmployeeIds, getTeamMemberIds } from '../utils/scopeHelper.js';
import { ROLES, sid, canReviewLeave, leaveApproverKind } from '../utils/permissions.js';
import { parseDateOnly, todayUTC, eachDayUTC, toDateOnlyStr } from '../utils/dates.js';
import { sendLeaveApplied, sendLeaveReviewed } from '../services/emailService.js';

const BACKDATE_LIMIT_DAYS = 30;
const DAY_MS = 86_400_000;

/* ---------------- helpers ---------------- */

const getOrCreateBalance = async (employeeId, year) => {
  const existing = await LeaveBalance.findOne({ employeeId, year });
  if (existing) return existing;

  const { leavePolicy: p } = await getSettings();
  const mk = (n) => ({ total: n, used: 0, remaining: n });
  try {
    return await LeaveBalance.create({
      employeeId,
      year,
      casual: mk(p.casual),
      sick: mk(p.sick),
      earned: mk(p.earned),
    });
  } catch (err) {
    if (err.code === 11000) return LeaveBalance.findOne({ employeeId, year }); // lost a race
    throw err;
  }
};

/** Working days in [start,end] per Settings.workingDays, minus declared holidays. */
const countWorkingDays = async (start, end) => {
  const { workingDays } = await getSettings();
  const holidays = await Holiday.find({ date: { $gte: start, $lte: end } }).select('date').lean();
  const holidaySet = new Set(holidays.map((h) => toDateOnlyStr(h.date)));

  let days = 0;
  for (const d of eachDayUTC(start, end)) {
    if (workingDays.includes(d.getUTCDay()) && !holidaySet.has(toDateOnlyStr(d))) days++;
  }
  return days;
};

const refund = (employeeId, year, type, days) =>
  LeaveBalance.updateOne(
    { employeeId, year },
    { $inc: { [`${type}.used`]: -days, [`${type}.remaining`]: days } }
  );

const adminEmails = async () => {
  const userIds = await User.find({ role: ROLES.ADMIN, isActive: true }).distinct('_id');
  return Employee.find({ userId: { $in: userIds } }).select('email firstName').lean();
};

/** Who should be told a leave is waiting? Direct manager only (Admin when none). */
const notifyApprovers = async (applicant, role, leave) => {
  const kind = leaveApproverKind({ applicantRole: role, teamLeadId: applicant.teamLeadId });
  let recipients = [];
  if (kind === 'team_lead') {
    const lead = await Employee.findById(applicant.teamLeadId).select('email firstName').lean();
    recipients = lead ? [lead] : [];
  } else if (kind === 'admin') {
    recipients = await adminEmails();
  }
  recipients.forEach((r) =>
    sendLeaveApplied(r.email, r.firstName, `${applicant.firstName} ${applicant.lastName}`, leave).catch(() => {})
  );
};

const toRow = (leaveDoc, actor) => {
  const json = leaveDoc.toJSON();
  const applicant = leaveDoc.employeeId; // populated
  return {
    ...json,
    canReview:
      leaveDoc.status === 'pending' &&
      canReviewLeave(actor, {
        employeeId: applicant,
        applicantRole: leaveDoc.applicantRole,
        teamLeadId: applicant?.teamLeadId,
      }),
    awaiting:
      leaveDoc.status === 'pending'
        ? leaveApproverKind({ applicantRole: leaveDoc.applicantRole, teamLeadId: applicant?.teamLeadId })
        : null,
  };
};

/* ---------------- employee endpoints ---------------- */

// POST /api/leaves
export const applyLeave = catchAsync(async (req, res) => {
  const emp = needEmployee(req);
  const { leaveType, reason } = req.body;

  const start = parseDateOnly(req.body.startDate);
  const end = parseDateOnly(req.body.endDate);
  if (!start || !end) throw new ApiError(400, 'Invalid date');
  if (end < start) throw new ApiError(400, 'End date must be on or after start date');
  if (start.getUTCFullYear() !== end.getUTCFullYear()) {
    throw new ApiError(400, 'A leave cannot span two calendar years — apply separately for each year');
  }
  if (start.getTime() < todayUTC().getTime() - BACKDATE_LIMIT_DAYS * DAY_MS) {
    throw new ApiError(400, `Leave cannot start more than ${BACKDATE_LIMIT_DAYS} days in the past`);
  }

  const totalDays = await countWorkingDays(start, end);
  if (totalDays === 0) throw new ApiError(400, 'Selected range has no working days (weekends/holidays only)');

  const overlap = await Leave.exists({
    employeeId: emp._id,
    status: { $in: ['pending', 'approved'] },
    startDate: { $lte: end },
    endDate: { $gte: start },
  });
  if (overlap) throw new ApiError(409, 'You already have a leave request overlapping these dates');

  // Atomic reserve — two simultaneous requests can never overspend the balance
  const year = start.getUTCFullYear();
  const bal = await getOrCreateBalance(emp._id, year);
  const reserved = await LeaveBalance.findOneAndUpdate(
    { _id: bal._id, [`${leaveType}.remaining`]: { $gte: totalDays } },
    { $inc: { [`${leaveType}.used`]: totalDays, [`${leaveType}.remaining`]: -totalDays } },
    { new: true }
  );
  if (!reserved) {
    throw new ApiError(
      400,
      `Insufficient ${leaveType} leave balance. Available: ${bal[leaveType].remaining}, requested: ${totalDays}`
    );
  }

  const applicantRole = req.user.role;
  const isOwner = applicantRole === ROLES.ADMIN; // nobody above the admin
  let leave;
  try {
    leave = await Leave.create({
      employeeId: emp._id,
      leaveType,
      startDate: start,
      endDate: end,
      totalDays,
      reason,
      applicantRole,
      ...(isOwner && {
        status: 'approved',
        autoApproved: true,
        reviewedAt: new Date(),
        reviewNote: 'Auto-approved (admin)',
      }),
    });
  } catch (err) {
    await refund(emp._id, year, leaveType, totalDays);
    throw err;
  }

  if (!isOwner) notifyApprovers(emp, applicantRole, leave).catch(() => {});
  res.status(201).json({ success: true, data: leave });
});

// GET /api/leaves/my
export const myLeaves = catchAsync(async (req, res) => {
  const emp = needEmployee(req);
  const leaves = await Leave.find({ employeeId: emp._id })
    .populate('reviewedBy', 'firstName lastName')
    .sort({ createdAt: -1 })
    .limit(500);

  const data = leaves.map((l) => ({
    ...l.toJSON(),
    awaiting:
      l.status === 'pending'
        ? leaveApproverKind({ applicantRole: l.applicantRole, teamLeadId: emp.teamLeadId })
        : null,
  }));
  res.json({ success: true, data });
});

// GET /api/leaves/my/balance
export const myBalance = catchAsync(async (req, res) => {
  const emp = needEmployee(req);
  const year = req.query.year || new Date().getFullYear();
  res.json({ success: true, data: await getOrCreateBalance(emp._id, year), year });
});

// PATCH /api/leaves/:id/cancel — pending, or approved but not started yet
export const cancelLeave = catchAsync(async (req, res) => {
  const emp = needEmployee(req);
  const leave = await Leave.findById(req.params.id);
  if (!leave) throw new ApiError(404, 'Leave not found');
  if (sid(leave.employeeId) !== sid(emp._id)) throw new ApiError(403, 'Not your leave request');

  const cancellable =
    leave.status === 'pending' || (leave.status === 'approved' && leave.startDate > todayUTC());
  if (!cancellable) {
    throw new ApiError(400, 'Only pending leaves, or approved leaves that have not started, can be cancelled');
  }

  // Atomic transition → refund exactly once
  const changed = await Leave.findOneAndUpdate(
    { _id: leave._id, status: leave.status },
    { status: 'cancelled' },
    { new: true }
  );
  if (!changed) throw new ApiError(409, 'Leave was just updated — refresh and try again');

  await refund(emp._id, leave.startDate.getUTCFullYear(), leave.leaveType, leave.totalDays);
  res.json({ success: true, data: changed, message: 'Leave cancelled' });
});

/* ---------------- manager endpoints ---------------- */

// GET /api/leaves — admin: all, team lead: their team's requests
export const listLeaves = catchAsync(async (req, res) => {
  const { page, limit, status, leaveType, employeeId } = req.query;
  const and = [];

  if (req.actor.role === ROLES.TEAM_LEAD) {
    and.push({ employeeId: { $in: await getTeamMemberIds(req.actor.employeeId) } });
  }
  if (status) and.push({ status });
  if (leaveType) and.push({ leaveType });
  if (employeeId) and.push({ employeeId });
  const query = and.length ? { $and: and } : {};

  const [items, total] = await Promise.all([
    Leave.find(query)
      .populate('employeeId', 'firstName lastName employeeId email teamLeadId')
      .populate('reviewedBy', 'firstName lastName')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Leave.countDocuments(query),
  ]);

  res.json({
    success: true,
    data: items.map((l) => toRow(l, req.actor)),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

// PATCH /api/leaves/:id/review
export const reviewLeave = catchAsync(async (req, res) => {
  const me = needEmployee(req);
  const { action, reviewNote } = req.body;

  const leave = await Leave.findById(req.params.id).populate(
    'employeeId',
    'firstName lastName employeeId email teamLeadId'
  );
  if (!leave) throw new ApiError(404, 'Leave not found');

  const applicant = leave.employeeId;
  if (sid(applicant) === sid(me._id)) {
    throw new ApiError(403, 'You cannot review your own leave');
  }
  if (
    !canReviewLeave(req.actor, {
      employeeId: applicant,
      applicantRole: leave.applicantRole,
      teamLeadId: applicant.teamLeadId,
    })
  ) {
    throw new ApiError(
      403,
      leave.applicantRole === ROLES.ADMIN
        ? 'Admin leaves are auto-approved'
        : leave.applicantRole === ROLES.TEAM_LEAD
        ? 'Team lead leave requests can only be reviewed by an admin'
        : 'Only the employee’s team lead (or an admin) can review this leave'
    );
  }
  if (leave.status !== 'pending') throw new ApiError(400, 'Only pending leaves can be reviewed');

  // Atomic pending → approved/rejected so a double-click can't refund twice
  const updated = await Leave.findOneAndUpdate(
    { _id: leave._id, status: 'pending' },
    {
      status: action === 'approve' ? 'approved' : 'rejected',
      reviewedBy: me._id,
      reviewNote,
      reviewedAt: new Date(),
    },
    { new: true }
  )
    .populate('employeeId', 'firstName lastName employeeId')
    .populate('reviewedBy', 'firstName lastName');
  if (!updated) throw new ApiError(409, 'This leave was just reviewed by someone else');

  if (action === 'reject') {
    await refund(applicant._id, leave.startDate.getUTCFullYear(), leave.leaveType, leave.totalDays);
  }

  sendLeaveReviewed(applicant.email, applicant.firstName, updated, action, reviewNote).catch(() => {});
  res.json({ success: true, data: updated });
});

/* ---------------- balances ---------------- */

const assertCanSeeEmployee = async (req, employeeId) => {
  const ids = await getScopedEmployeeIds(req.actor);
  if (ids && !ids.some((i) => String(i) === employeeId)) {
    throw new ApiError(403, 'Not authorized to view this employee');
  }
  if (!(await Employee.exists({ _id: employeeId }))) throw new ApiError(404, 'Employee not found');
};

// GET /api/leaves/balance/:employeeId
export const getEmployeeBalance = catchAsync(async (req, res) => {
  await assertCanSeeEmployee(req, req.params.employeeId);
  const year = req.query.year || new Date().getFullYear();
  res.json({ success: true, data: await getOrCreateBalance(req.params.employeeId, year), year });
});

// PUT /api/leaves/balance/:employeeId (admin)
export const updateEmployeeBalance = catchAsync(async (req, res) => {
  if (!(await Employee.exists({ _id: req.params.employeeId }))) throw new ApiError(404, 'Employee not found');

  const year = req.body.year || new Date().getFullYear();
  const bal = await getOrCreateBalance(req.params.employeeId, year);

  for (const type of ['casual', 'sick', 'earned', 'unpaid']) {
    const total = req.body.balances[type]?.total;
    if (total === undefined) continue;
    if (total < bal[type].used) {
      throw new ApiError(400, `${type}: total (${total}) cannot be lower than days already used (${bal[type].used})`);
    }
    bal[type].total = total;
    bal[type].remaining = total - bal[type].used;
  }
  await bal.save();
  res.json({ success: true, data: bal });
});
