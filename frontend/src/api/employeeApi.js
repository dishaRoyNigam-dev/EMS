import api from './axios';

export const listEmployees = (params) => api.get('/employees', { params });
export const getEmployee = (id) => api.get(`/employees/${id}`);
export const createEmployee = (data) => api.post('/employees', data);
export const updateEmployee = (id, data) => api.put(`/employees/${id}`, data);
export const updateEmployeeStatus = (id, isActive) =>
  api.patch(`/employees/${id}/status`, { isActive });
export const deleteEmployee = (id) => api.delete(`/employees/${id}`);
export const getEmployeeOptions = () => api.get('/employees/options');
export const getTeamLeads = () => api.get('/employees/team-leads');
export const resetEmployeePassword = (id, newPassword) =>
  api.patch(`/employees/${id}/password`, { newPassword });
