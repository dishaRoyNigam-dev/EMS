import api from './axios';
export const getMySalaryApi = () => api.get('/employees/salary/my');
export const listSalariesApi = () => api.get('/employees/salary');
export const getDirectoryApi = () => api.get('/employees/directory');