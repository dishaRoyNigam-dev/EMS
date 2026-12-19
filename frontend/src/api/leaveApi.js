import api from './axios';

export const applyLeaveApi = (data) => api.post('/leaves', data);
export const getMyLeavesApi = () => api.get('/leaves/my');
export const getMyBalanceApi = (params) => api.get('/leaves/my/balance', { params });
export const cancelLeaveApi = (id) => api.patch(`/leaves/${id}/cancel`);
export const listLeavesApi = (params) => api.get('/leaves', { params });
export const reviewLeaveApi = (id, data) => api.patch(`/leaves/${id}/review`, data);
export const getEmployeeBalanceApi = (employeeId, params) =>
  api.get(`/leaves/balance/${employeeId}`, { params });