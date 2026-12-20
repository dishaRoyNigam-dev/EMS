/**
 * Single source of truth for the EMS authorization matrix.
 * Every function here is pure (no DB access) so it can be unit-tested.
 *
 * Hierarchy
 *   Admin (org-wide, nobody above)
 *    └─ Team Lead  (manager = Admin)
 *        └─ Employee (manager = Team Lead via employee.teamLeadId; Admin if none)
 */

export const ROLES = Object.freeze({
  ADMIN: 'admin',
  TEAM_LEAD: 'team_lead',
  EMPLOYEE: 'employee',
});

export const TASK_CLOSED = ['approved', 'cancelled'];

/** Normalise ObjectId | populated doc | string → string id (or null) */
export const sid = (v) => (v == null ? null : String(v._id ?? v));

/** Actor = the logged-in person: role comes from User, employeeId from Employee profile. */
export const makeActor = (user, employee) => ({
  userId: sid(user?._id),
  role: user?.role,
  employeeId: sid(employee?._id),
});

const isAdmin = (a) => a.role === ROLES.ADMIN;
const isLead = (a) => a.role === ROLES.TEAM_LEAD;

/* ------------------------------------------------------------------ */
/*  TASKS                                                              */
/* ------------------------------------------------------------------ */

/**
 * Who can assign to whom
 *   Admin      → anyone (incl. self)
 *   Team Lead  → own team members + self
 *   Employee   → nobody
 */
export const canAssignTask = (actor, assignee) => {
  if (!actor?.employeeId || !assignee) return false;
  if (isAdmin(actor)) return true;
  if (isLead(actor)) {
    return sid(assignee._id) === actor.employeeId || sid(assignee.teamLeadId) === actor.employeeId;
  }
  return false;
};

/**
 * Who approves a task
 *   - the assigner
 *   - Team Lead's self-task → Admin
 *   - Admin's self-task     → nobody (auto-approved on submit, see task.autoApprove)
 *   - nobody ever reviews a task assigned to themselves
 *   - Admin may override for any task that isn't their own (org-wide power)
 */
export const canReviewTask = (actor, task) => {
  if (!actor?.employeeId || task.autoApprove) return false;
  const assignee = sid(task.assignedTo);
  const assigner = sid(task.assignedBy);
  if (actor.employeeId === assignee) return false;
  if (isAdmin(actor)) return true;
  return isLead(actor) && actor.employeeId === assigner;
};

/** assigneeTeamLeadId lets a Team Lead see (read-only) everything their team is working on. */
export const canViewTask = (actor, task, assigneeTeamLeadId = null) => {
  if (!actor?.employeeId) return false;
  if (isAdmin(actor)) return true;
  if (actor.employeeId === sid(task.assignedTo) || actor.employeeId === sid(task.assignedBy)) return true;
  return isLead(actor) && sid(assigneeTeamLeadId) === actor.employeeId;
};

/** Edit / re-assign / cancel: the creator (if still a manager) or Admin, while task is open. */
export const canManageTask = (actor, task) => {
  if (!actor?.employeeId || TASK_CLOSED.includes(task.status)) return false;
  if (isAdmin(actor)) return true;
  return isLead(actor) && actor.employeeId === sid(task.assignedBy);
};

export const taskPermissions = (actor, task, assigneeTeamLeadId = null) => {
  const isAssignee = !!actor.employeeId && actor.employeeId === sid(task.assignedTo);
  const open = !TASK_CLOSED.includes(task.status);
  return {
    canView: canViewTask(actor, task, assigneeTeamLeadId),
    canComment: canViewTask(actor, task, assigneeTeamLeadId),
    canEdit: canManageTask(actor, task) && task.status !== 'submitted',
    canCancel: canManageTask(actor, task),
    canReview: task.status === 'submitted' && canReviewTask(actor, task),
    isAssignee,
    canStart: isAssignee && task.status === 'pending',
    canSubmit: isAssignee && task.status === 'in-progress',
    canResume: isAssignee && task.status === 'rejected',
    canUpload: isAssignee && ['pending', 'in-progress', 'rejected'].includes(task.status) && open,
  };
};

/* ------------------------------------------------------------------ */
/*  LEAVES                                                             */
/* ------------------------------------------------------------------ */

/**
 * "Leave is approved by your direct manager."
 *   Employee (has team lead) → that Team Lead   (+ Admin override)
 *   Employee (no team lead)  → Admin
 *   Team Lead                → Admin
 *   Admin                    → nobody (auto-approved, owner)
 * Nobody ever approves their own leave.
 *
 * leave = { employeeId, applicantRole, teamLeadId }
 */
export const canReviewLeave = (actor, leave) => {
  if (!actor?.employeeId) return false;
  if (actor.employeeId === sid(leave.employeeId)) return false; // no self-approval
  if (leave.applicantRole === ROLES.ADMIN) return false; // auto-approved
  if (isAdmin(actor)) return true;
  return (
    isLead(actor) &&
    leave.applicantRole === ROLES.EMPLOYEE &&
    !!leave.teamLeadId &&
    sid(leave.teamLeadId) === actor.employeeId
  );
};

/** Who is expected to act — used for UI hints and notification routing. */
export const leaveApproverKind = ({ applicantRole, teamLeadId }) => {
  if (applicantRole === ROLES.ADMIN) return 'none';
  if (applicantRole === ROLES.EMPLOYEE && teamLeadId) return 'team_lead';
  return 'admin';
};
