import api from './axios';
export const listHolidaysApi = (params) => api.get('/holidays', { params });
export const createHolidayApi = (data) => api.post('/holidays', data);
export const updateHolidayApi = (id, data) => api.put(`/holidays/${id}`, data);
export const deleteHolidayApi = (id) => api.delete(`/holidays/${id}`);