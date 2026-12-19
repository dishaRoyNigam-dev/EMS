import Employee from '../models/Employee.js';
import Attendance from '../models/Attendance.js';
import Leave from '../models/Leave.js';
import LeaveBalance from '../models/LeaveBalance.js';
import Task from '../models/Task.js';
import Announcement from '../models/Announcement.js';
import Holiday from '../models/Holiday.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';

const getDateString = (d = new Date()) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

// GET /api/dashboard/admin — admin sees org, team_lead sees team
export const overviewDashboard = catchAsync(async (req, res) => {
  const isTeamLead = req.user.role === 'team_lead';
  const me = await Employee.findOne({ userId: req.user._id });
  if (!me) throw new ApiError(404, 'Employee profile not found');

  let scopeEmpIds = null;
  if (isTeamLead) {
    const teamMembers = await Employee.find({ teamLeadId: me._id }).select('_id');
    scopeEmpIds = teamMembers.map((m) => m._id);
  }

  const today = getDateString();
  const now = new Date();

  // Filters based on role
  const empFilter = isTeamLead
    ? { _id: { $in: scopeEmpIds } }
    : { status: 'active' };
  const attFilter = isTeamLead ? { employeeId: { $in: scopeEmpIds } } : {};
  const leaveFilter = isTeamLead ? { employeeId: { $in: scopeEmpIds } } : {};
  const taskFilter = isTeamLead ? { assignedTo: { $in: scopeEmpIds } } : {};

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
    Attendance.countDocuments({
      ...attFilter,
      date: today,
      status: { $in: ['present', 'wfh'] },
    }),
    Leave.countDocuments({
      ...leaveFilter,
      status: 'approved',
      startDate: { $lte: now },
      endDate: { $gte: now },
    }),
    Leave.countDocuments({ ...leaveFilter, status: 'pending' }),
    Task.countDocuments({
      ...taskFilter,
      status: { $in: ['pending', 'in-progress'] },
    }),
    Task.countDocuments({ ...taskFilter, status: 'submitted' }),
    Task.countDocuments({
      ...taskFilter,
      status: { $in: ['pending', 'in-progress'] },
      deadline: { $lt: now },
    }),
    Announcement.find()
      .sort({ createdAt: -1 })
      .limit(3)
      .populate('createdBy', 'firstName lastName')
      .select('title createdAt priority'),
  ]);

  // ===== Charts =====

  // Attendance trend — last 7 days
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  const startDate = getDateString(sevenDaysAgo);

  const attendanceTrendRaw = await Attendance.aggregate([
    { $match: { ...attFilter, date: { $gte: startDate, $lte: today } } },
    {
      $group: {
        _id: '$date',
        present: {
          $sum: { $cond: [{ $in: ['$status', ['present', 'wfh']] }, 1, 0] },
        },
        absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
        leave: { $sum: { $cond: [{ $eq: ['$status', 'leave'] }, 1, 0] } },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  // Fill missing dates
  const attendanceTrend = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const ds = getDateString(d);
    const found = attendanceTrendRaw.find((r) => r._id === ds);
    attendanceTrend.push({
      date: ds.slice(5), // "MM-DD"
      present: found?.present || 0,
      absent: found?.absent || 0,
      leave: found?.leave || 0,
    });
  }

  // Department distribution
  const deptMatch = isTeamLead ? { _id: { $in: scopeEmpIds } } : { status: 'active' };
  const deptDistribution = await Employee.aggregate([
    { $match: deptMatch },
    { $group: { _id: '$departmentId', count: { $sum: 1 } } },
    {
      $lookup: {
        from: 'departments',
        localField: '_id',
        foreignField: '_id',
        as: 'dept',
      },
    },
    { $unwind: { path: '$dept', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        name: { $ifNull: ['$dept.name', 'Unassigned'] },
        count: 1,
        _id: 0,
      },
    },
    { $sort: { count: -1 } },
  ]);

  // Task status distribution
  const taskDistribution = await Task.aggregate([
    { $match: taskFilter },
    { $group: { _id: '$status', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);

  res.json({
    success: true,
    data: {
      scope: isTeamLead ? 'team' : 'organization',
      stats: {
        totalEmployees,
        presentToday,
        onLeaveToday,
        pendingLeaves,
        openTasks,
        submittedTasks,
        overdueTasks,
      },
      charts: {
        attendanceTrend,
        deptDistribution,
        taskDistribution,
      },
      recentAnnouncements,
    },
  });
});

// GET /api/dashboard/employee
export const employeeDashboard = catchAsync(async (req, res) => {
  const emp = await Employee.findOne({ userId: req.user._id });
  if (!emp) throw new ApiError(404, 'Employee profile not found');

  const today = getDateString();
  const year = new Date().getFullYear();
  const now = new Date();

  const [
    todayAttendance,
    leaveBalance,
    myTasks,
    recentAnnouncements,
    upcomingHolidays,
  ] = await Promise.all([
    Attendance.findOne({ employeeId: emp._id, date: today }),
    LeaveBalance.findOne({ employeeId: emp._id, year }),
    Task.find({ assignedTo: emp._id })
      .sort({ deadline: 1 })
      .limit(5)
      .select('title status priority deadline'),
    Announcement.find({
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
    })
      .sort({ createdAt: -1 })
      .limit(3)
      .populate('createdBy', 'firstName lastName')
      .select('title content createdAt priority'),
    Holiday.find({ date: { $gte: now } })
      .sort({ date: 1 })
      .limit(3)
      .select('name date'),
  ]);

  res.json({
    success: true,
    data: {
      todayAttendance,
      leaveBalance,
      tasks: myTasks,
      announcements: recentAnnouncements,
      upcomingHolidays,
    },
  });
});