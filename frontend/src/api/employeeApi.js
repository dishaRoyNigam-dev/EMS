import api from './axios';

export const listEmployees = (params) => api.get('/employees', { params });
export const getEmployee = (id) => api.get(`/employees/${id}`);
export const createEmployee = (data) => api.post('/employees', data);
export const updateEmployee = (id, data) => api.put(`/employees/${id}`, data);
export const updateEmployeeStatus = (id, isActive) =>
  api.patch(`/employees/${id}/status`, { isActive });
export const deleteEmployee = (id) => api.delete(`/employees/${id}`);