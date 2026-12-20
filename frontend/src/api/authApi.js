import api from './axios';

export const loginApi = (data) => api.post('/auth/login', data);
export const refreshApi = () => api.post('/auth/refresh');
export const logoutApi = () => api.post('/auth/logout');
export const meApi = () => api.get('/auth/me');
export const changePasswordApi = (data) => api.patch('/auth/change-password', data);
