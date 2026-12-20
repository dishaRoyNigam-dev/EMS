import User from '../models/User.js';
import Session from '../models/Session.js';
import Employee from '../models/Employee.js';
import Department from '../models/Department.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';
import { needEmployee } from '../middlewares/authMiddleware.js';
import { getScopedEmployeeIds, getTeamMemberIds } from '../utils/scopeHelper.js';
import { ROLES, sid } from '../utils/permissions.js';
import { parseDateOnly, escapeRegex } from '../utils/dates.js';

const isAdmin = (req) => req.user.role === ROLES.ADMIN;

// Salary + bank details are HR-sensitive: admin (and the owner via /salary/my) only
const PRIVATE_FIELDS = '-salary -bankDetails';

const merge = (current, patch) => ({ ...(current?.toObject?.() ?? current ?? {}), ...patch });

const countActiveAdmins = () =>
  User.countDocuments({ role: ROLES.ADMIN, isActive: true });

/** Team lead must be an existing, active employee whose login role is team_lead. */
const assertValidTeamLead = async (teamLeadId, selfId = null) => {
  if (selfId && sid(teamLeadId) === sid(selfId)) {
    throw new ApiError(400, 'An employee cannot be their own team lead');
  }
  const lead = await Employee.findById(teamLeadId).select('status userId');
  if (!lead || lead.status !== 'active') throw new ApiError(400, 'Team lead not found or inactive');
  const leadUser = await User.findById(lead.userId).select('role isActive');
  if (!leadUser || leadUser.role !== ROLES.TEAM_LEAD || !leadUser.isActive) {
    throw new ApiError(400, 'Selected person is not an active Team Lead');
  }
};

const assertDepartment = async (departmentId) => {
  if (!departmentId) return;
  if (!(await Department.exists({ _id: departmentId }))) {
    throw new ApiError(400, 'Department not found');
  }
};

const withUser = (emp, user) => ({
  ...emp.toObject(),
  role: user?.role || 'employee',
  isActive: user?.isActive ?? true,
  lastLogin: user?.lastLogin || null,
});

// POST /api/employees  (admin)
export const createEmployee = catchAsync(async (req, res) => {
  const { email, password, role, teamLeadId, departmentId, joiningDate, dob, ...rest } = req.body;

  const [existingUser, existingEmpId] = await Promise.all([
    User.exists({ email }),
    Employee.exists({ employeeId: rest.employeeId }),
  ]);
  if (existingUser) throw new ApiError(409, 'Email already registered');
  if (existingEmpId) throw new ApiError(409, 'Employee ID already exists');

  // Only plain employees report to a Team Lead; leads report to Admin implicitly
  const effectiveLead = role === ROLES.EMPLOYEE ? teamLeadId || null : null;
  if (effectiveLead) await assertValidTeamLead(effectiveLead);
  await assertDepartment(departmentId);

  // Works on standalone MongoDB too (no transaction needed): compensate on failure
  const user = await User.create({ email, password, role });
  let emp;
  try {
    emp = await Employee.create({
      ...rest,
      email,
      userId: user._id,
      teamLeadId: effectiveLead || undefined,
      departmentId: departmentId || undefined,
      joiningDate: joiningDate ? parseDateOnly(joiningDate) : undefined,
      dob: dob ? parseDateOnly(dob) : undefined,
    });
  } catch (err) {
    await User.deleteOne({ _id: user._id });
    throw err;
  }

  const populated = await Employee.findById(emp._id)
    .select(isAdmin(req) ? '' : PRIVATE_FIELDS)
    .populate('departmentId', 'name')
    .populate('teamLeadId', 'firstName lastName employeeId');

  res.status(201).json({ success: true, data: withUser(populated, user) });
});

// GET /api/employees (admin: all, team lead: own team + self)
export const listEmployees = catchAsync(async (req, res) => {
  const { page, limit, search, departmentId, status, role } = req.query;

  const scopedIds = await getScopedEmployeeIds(req.actor);
  const q = {};
  if (scopedIds) q._id = { $in: scopedIds };
  if (departmentId) q.departmentId = departmentId;
  if (status) q.status = status;
  if (search) {
    const rx = { $regex: escapeRegex(search), $options: 'i' };
    q.$or = [{ firstName: rx }, { lastName: rx }, { email: rx }, { employeeId: rx }, { designation: rx }];
  }
  if (role) {
    const ids = await User.find({ role }).distinct('_id');
    q.userId = { $in: ids };
  }

  const [items, total] = await Promise.all([
    Employee.find(q)
      .select(isAdmin(req) ? '' : PRIVATE_FIELDS)
      .populate('departmentId', 'name')
      .populate('teamLeadId', 'firstName lastName employeeId')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Employee.countDocuments(q),
  ]);

  const users = await User.find({ _id: { $in: items.map((e) => e.userId) } }).select(
    'role isActive lastLogin'
  );
  const byId = new Map(users.map((u) => [String(u._id), u]));

  res.json({
    success: true,
    data: items.map((e) => withUser(e, byId.get(String(e.userId)))),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

// GET /api/employees/options — light list for pickers (assign task, filters)
//   admin → every active employee; team lead → self + active team
export const employeeOptions = catchAsync(async (req, res) => {
  const scopedIds = await getScopedEmployeeIds(req.actor);
  const filter = { status: 'active' };
  if (scopedIds) filter._id = { $in: scopedIds };

  const items = await Employee.find(filter)
    .select('firstName lastName employeeId designation teamLeadId')
    .sort({ firstName: 1 })
    .lean();
  res.json({ success: true, data: items });
});

// GET /api/employees/team-leads (admin) — for the "Team Lead" dropdown in the employee form
export const listTeamLeads = catchAsync(async (req, res) => {
  const leadUserIds = await User.find({ role: ROLES.TEAM_LEAD, isActive: true }).distinct('_id');
  const items = await Employee.find({ userId: { $in: leadUserIds }, status: 'active' })
    .select('firstName lastName employeeId')
    .sort({ firstName: 1 })
    .lean();
  res.json({ success: true, data: items });
});

// GET /api/employees/:id
export const getEmployee = catchAsync(async (req, res) => {
  const scopedIds = await getScopedEmployeeIds(req.actor);
  if (scopedIds && !scopedIds.some((id) => String(id) === req.params.id)) {
    throw new ApiError(403, 'Not authorized to view this employee');
  }

  const emp = await Employee.findById(req.params.id)
    .select(isAdmin(req) ? '' : PRIVATE_FIELDS)
    .populate('departmentId', 'name description')
    .populate('teamLeadId', 'firstName lastName employeeId designation');
  if (!emp) throw new ApiError(404, 'Employee not found');

  const user = await User.findById(emp.userId).select('role isActive lastLogin');
  res.json({ success: true, data: withUser(emp, user) });
});

// PUT /api/employees/:id  (admin)
export const updateEmployee = catchAsync(async (req, res) => {
  const emp = await Employee.findById(req.params.id);
  if (!emp) throw new ApiError(404, 'Employee not found');
  const user = await User.findById(emp.userId);
  if (!user) throw new ApiError(404, 'Linked user account not found');

  const { role, status, salary, address, bankDetails, teamLeadId, departmentId, joiningDate, dob, ...updates } =
    req.body;
  const isSelf = sid(emp._id) === req.actor.employeeId;
  const newRole = role ?? user.role;

  /* ---- role change guards ---- */
  if (role && role !== user.role) {
    if (isSelf) throw new ApiError(400, 'You cannot change your own role');
    if (user.role === ROLES.TEAM_LEAD) {
      const members = await Employee.countDocuments({ teamLeadId: emp._id, status: 'active' });
      if (members > 0) {
        throw new ApiError(400, `Reassign this team lead's ${members} active member(s) before changing the role`);
      }
    }
    if (user.role === ROLES.ADMIN && user.isActive && (await countActiveAdmins()) <= 1) {
      throw new ApiError(400, 'Cannot demote the last active admin');
    }
  }

  /* ---- team lead assignment ---- */
  if (newRole !== ROLES.EMPLOYEE) {
    emp.teamLeadId = undefined; // leads/admins have no team lead
  } else if (teamLeadId !== undefined) {
    if (teamLeadId) {
      await assertValidTeamLead(teamLeadId, emp._id);
      emp.teamLeadId = teamLeadId;
    } else {
      emp.teamLeadId = undefined;
    }
  }

  if (departmentId !== undefined) {
    await assertDepartment(departmentId);
    emp.departmentId = departmentId || undefined;
  }

  /* ---- status ⇄ login sync ---- */
  if (status) {
    if (status !== 'active' && isSelf) throw new ApiError(400, 'You cannot deactivate your own account');
    if (status !== 'active' && user.role === ROLES.ADMIN && user.isActive && (await countActiveAdmins()) <= 1) {
      throw new ApiError(400, 'Cannot deactivate the last active admin');
    }
    emp.status = status;
    user.isActive = status === 'active';
    if (!user.isActive) await Session.deleteMany({ userId: user._id });
  }

  /* ---- plain fields ---- */
  Object.assign(emp, updates);
  if (joiningDate) emp.joiningDate = parseDateOnly(joiningDate);
  if (dob) emp.dob = parseDateOnly(dob);
  if (salary) emp.salary = merge(emp.salary, salary);
  if (address) emp.address = merge(emp.address, address);
  if (bankDetails) emp.bankDetails = merge(emp.bankDetails, bankDetails);

  if (role) user.role = role;

  await emp.save();
  if (user.isModified()) await user.save({ validateBeforeSave: false });

  const updated = await Employee.findById(emp._id)
    .populate('departmentId', 'name')
    .populate('teamLeadId', 'firstName lastName employeeId');
  res.json({ success: true, data: withUser(updated, user) });
});

// PATCH /api/employees/:id/status  (admin) — activate / deactivate login
export const updateEmployeeStatus = catchAsync(async (req, res) => {
  const { isActive } = req.body;
  const emp = await Employee.findById(req.params.id);
  if (!emp) throw new ApiError(404, 'Employee not found');
  const user = await User.findById(emp.userId);

  if (!isActive) {
    if (sid(emp._id) === req.actor.employeeId) throw new ApiError(400, 'You cannot deactivate your own account');
    if (user.role === ROLES.ADMIN && user.isActive && (await countActiveAdmins()) <= 1) {
      throw new ApiError(400, 'Cannot deactivate the last active admin');
    }
    if (user.role === ROLES.TEAM_LEAD) {
      const members = await Employee.countDocuments({ teamLeadId: emp._id, status: 'active' });
      if (members > 0) throw new ApiError(400, `Reassign this team lead's ${members} active member(s) first`);
    }
  }

  user.isActive = isActive;
  if (!isActive) await Session.deleteMany({ userId: user._id });
  emp.status = isActive ? 'active' : emp.status === 'active' ? 'inactive' : emp.status;
  await Promise.all([user.save({ validateBeforeSave: false }), emp.save()]);

  res.json({ success: true, message: isActive ? 'Employee activated' : 'Employee deactivated' });
});

// PATCH /api/employees/:id/password (admin) — reset someone's password
export const resetEmployeePassword = catchAsync(async (req, res) => {
  const emp = await Employee.findById(req.params.id).select('userId');
  if (!emp) throw new ApiError(404, 'Employee not found');
  const user = await User.findById(emp.userId).select('+password');
  user.password = req.body.newPassword;
  await user.save();
  await Session.deleteMany({ userId: user._id });
  res.json({ success: true, message: 'Password reset. The user was signed out everywhere.' });
});

// DELETE /api/employees/:id  (admin) — soft delete
export const deleteEmployee = catchAsync(async (req, res) => {
  const emp = await Employee.findById(req.params.id);
  if (!emp) throw new ApiError(404, 'Employee not found');
  const user = await User.findById(emp.userId);

  if (sid(emp._id) === req.actor.employeeId) throw new ApiError(400, 'You cannot delete your own account');
  if (user?.role === ROLES.ADMIN && user.isActive && (await countActiveAdmins()) <= 1) {
    throw new ApiError(400, 'Cannot remove the last active admin');
  }
  const members = (await getTeamMemberIds(emp._id)).length;
  if (members > 0) throw new ApiError(400, `Reassign this person's ${members} team member(s) first`);

  emp.status = 'terminated';
  await emp.save();
  if (user) {
    user.isActive = false;
    await user.save({ validateBeforeSave: false });
    await Session.deleteMany({ userId: user._id });
  }
  res.json({ success: true, message: 'Employee terminated & deactivated' });
});

// GET /api/employees/directory — active employees (any authenticated user)
export const getDirectory = catchAsync(async (req, res) => {
  const employees = await Employee.find({ status: 'active' })
    .select('firstName lastName email phone designation departmentId profilePic employeeId')
    .populate('departmentId', 'name')
    .sort({ firstName: 1 });
  res.json({ success: true, data: employees });
});

// GET /api/employees/salary/my
export const getMySalary = catchAsync(async (req, res) => {
  const me = needEmployee(req);
  const emp = await Employee.findById(me._id).select(
    'firstName lastName employeeId designation salary bankDetails'
  );
  res.json({ success: true, data: emp });
});

// GET /api/employees/salary (admin)
export const listSalaries = catchAsync(async (req, res) => {
  const employees = await Employee.find({ status: 'active' })
    .select('firstName lastName employeeId designation salary departmentId')
    .populate('departmentId', 'name')
    .sort({ firstName: 1 });
  res.json({ success: true, data: employees });
});
