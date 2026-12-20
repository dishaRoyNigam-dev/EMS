import Employee from '../models/Employee.js';
import Attendance from '../models/Attendance.js';
import Leave from '../models/Leave.js';
import LeaveBalance from '../models/LeaveBalance.js';
import Task from '../models/Task.js';
import Announcement from '../models/Announcement.js';
import Holiday from '../models/Holiday.js';
import Department from '../models/Department.js';
import catchAsync from '../utils/catchAsync.js';
import { needEmployee } from '../middlewares/authMiddleware.js';
import { getTeamMemberIds, getScopedEmployeeIds, taskScopeFilter } from '../utils/scopeHelper.js';
import { ROLES } from '../utils/permissions.js';
import { dateStr, todayUTC } from '../utils/dates.js';

const OPEN = ['pending', 'in-progress', 'rejected'];

// GET /api/dashboard/admin — admin sees the organisation, team lead sees own team (+ self)
export const overviewDashboard = catchAsync(async (req, res) => {
  const isLead = req.actor.role === ROLES.TEAM_LEAD;
  const today = dateStr();
  const now = new Date();
  const todayDate = todayUTC();

  const scopeIds = await getScopedEmployeeIds(req.actor); // null for admin
  const teamOnlyIds = isLead ? await getTeamMemberIds(req.actor.employeeId) : null; // leaves a lead may review

  const empFilter = scopeIds ? { _id: { $in: scopeIds }, status: 'active' } : { status: 'active' };
  const attFilter = scopeIds ? { employeeId: { $in: scopeIds } } : {};
  const leaveFilter = teamOnlyIds ? { employeeId: { $in: teamOnlyIds } } : {};
  const taskFilter = await taskScopeFilter(req.actor);

  const [
    totalEmployees,
    presentToday,
    onLeaveToday,
    pendingLeaves,
    openTasks,
    submittedTasks,
    overdueTasks,
    recentAnnouncements,
  ] = await Promise.all([
    Employee.countDocuments(empFilter),
    Attendance.countDocuments({ ...attFilter, date: today, status: { $in: ['present', 'wfh', 'half-day'] } }),
    Leave.countDocuments({
      ...(scopeIds ? { employeeId: { $in: scopeIds } } : {}),
      status: 'approved',
      startDate: { $lte: todayDate },
      endDate: { $gte: todayDate },
    }),
    Leave.countDocuments({ ...leaveFilter, status: 'pending' }), // only what this user can act on
    Task.countDocuments({ ...taskFilter, status: { $in: OPEN } }),
    Task.countDocuments({ ...taskFilter, status: 'submitted' }),
    Task.countDocuments({ ...taskFilter, status: { $in: [...OPEN, 'submitted'] }, deadline: { $lt: now } }),
    Announcement.find({ $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] })
      .sort({ createdAt: -1 })
      .limit(3)
      .populate('createdBy', 'firstName lastName')
      .select('title createdAt priority'),
  ]);

  // Attendance trend — last 7 calendar days (business timezone)
  const days = Array.from({ length: 7 }, (_, i) => dateStr(new Date(Date.now() - (6 - i) * 86_400_000)));
  const trendRaw = await Attendance.aggregate([
    { $match: { ...attFilter, date: { $gte: days[0], $lte: days[6] } } },
    { $group: { _id: { date: '$date', status: '$status' }, count: { $sum: 1 } } },
  ]);
  const bucket = { present: 'present', wfh: 'present', 'half-day': 'present', absent: 'absent', leave: 'leave' };
  const attendanceTrend = days.map((ds) => {
    const row = { date: ds.slice(5), present: 0, absent: 0, leave: 0 };
    trendRaw.filter((r) => r._id.date === ds).forEach((r) => {
      if (bucket[r._id.status]) row[bucket[r._id.status]] += r.count;
    });
    return row;
  });

  const deptRaw = await Employee.aggregate([
    { $match: empFilter },
    { $group: { _id: '$departmentId', count: { $sum: 1 } } },
  ]);
  const deptNames = new Map(
    (await Department.find({ _id: { $in: deptRaw.map((d) => d._id).filter(Boolean) } }).select('name').lean()).map((d) => [
      String(d._id),
      d.name,
    ])
  );
  const deptDistribution = deptRaw
    .map((d) => ({ name: (d._id && deptNames.get(String(d._id))) || 'Unassigned', count: d.count }))
    .sort((a, b) => b.count - a.count);

  const taskDistribution = await Task.aggregate([
    { $match: taskFilter },
    { $group: { _id: '$status', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);

  res.json({
    success: true,
    data: {
      scope: isLead ? 'team' : 'organization',
      stats: { totalEmployees, presentToday, onLeaveToday, pendingLeaves, openTasks, submittedTasks, overdueTasks },
      charts: { attendanceTrend, deptDistribution, taskDistribution },
      recentAnnouncements,
    },
  });
});

// GET /api/dashboard/employee
export const employeeDashboard = catchAsync(async (req, res) => {
  const emp = needEmployee(req);
  const now = new Date();
  const year = now.getFullYear();

  const annFilter = { $and: [{ $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] }] };
  if (req.user.role !== ROLES.ADMIN) {
    annFilter.$and.push({ $or: [{ targetDepartment: null }, { targetDepartment: emp.departmentId ?? null }] });
  }

  const [todayAttendance, leaveBalance, myTasks, recentAnnouncements, upcomingHolidays] = await Promise.all([
    Attendance.findOne({ employeeId: emp._id, date: dateStr() }),
    LeaveBalance.findOne({ employeeId: emp._id, year }),
    Task.find({ assignedTo: emp._id, status: { $nin: ['cancelled'] } })
      .sort({ deadline: 1 })
      .limit(5)
      .select('title status priority deadline'),
    Announcement.find(annFilter)
      .sort({ createdAt: -1 })
      .limit(3)
      .populate('createdBy', 'firstName lastName')
      .select('title content createdAt priority'),
    Holiday.find({ date: { $gte: todayUTC() } }).sort({ date: 1 }).limit(3).select('name date'),
  ]);

  res.json({
    success: true,
    data: { todayAttendance, leaveBalance, tasks: myTasks, announcements: recentAnnouncements, upcomingHolidays },
  });
});
