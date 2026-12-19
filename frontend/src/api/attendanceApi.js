import api from './axios';

export const checkInApi = (data = {}) => api.post('/attendance/check-in', data);
export const checkOutApi = () => api.post('/attendance/check-out');
export const getTodayApi = () => api.get('/attendance/today');
export const getMyAttendanceApi = (params) => api.get('/attendance/my', { params });
export const listAttendanceApi = (params) => api.get('/attendance', { params });
export const manualMarkApi = (data) => api.post('/attendance', data);
export const updateAttendanceApi = (id, data) => api.put(`/attendance/${id}`, data);
export const deleteAttendanceApi = (id) => api.delete(`/attendance/${id}`);