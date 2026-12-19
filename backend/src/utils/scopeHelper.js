import Employee from '../models/Employee.js';

export const getScopedEmployeeIds = async (user) => {
  if (user.role === 'admin') return null; // no restriction

  if (user.role === 'team_lead') {
    const me = await Employee.findOne({ userId: user._id });
    if (!me) return [];
    const team = await Employee.find({ teamLeadId: me._id }).select('_id');
    return [...team.map((t) => t._id), me._id];
  }
  return [];
};