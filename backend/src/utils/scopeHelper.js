import Employee from '../models/Employee.js';
import { ROLES } from './permissions.js';

/** Direct reports of a team lead (any status – history must stay visible). */
export const getTeamMemberIds = async (leadEmployeeId) => {
  if (!leadEmployeeId) return [];
  const team = await Employee.find({ teamLeadId: leadEmployeeId }).select('_id').lean();
  return team.map((t) => t._id);
};

/**
 * Which employees can this actor see?
 *   admin      → null (no restriction)
 *   team_lead  → team members + self
 *   employee   → self only
 */
export const getScopedEmployeeIds = async (actor) => {
  if (actor.role === ROLES.ADMIN) return null;
  if (!actor.employeeId) return [];
  if (actor.role === ROLES.TEAM_LEAD) {
    const team = await getTeamMemberIds(actor.employeeId);
    return [...team, actor.employeeId];
  }
  return [actor.employeeId];
};

/** Mongo filter limiting Task queries to what the actor may see. */
export const taskScopeFilter = async (actor) => {
  if (actor.role === ROLES.ADMIN) return {};
  const ids = await getScopedEmployeeIds(actor);
  return { $or: [{ assignedTo: { $in: ids } }, { assignedBy: actor.employeeId }] };
};
