import api from './axios';
export const getAdminDashboardApi = () => api.get('/dashboard/admin');
export const getEmployeeDashboardApi = () => api.get('/dashboard/employee');