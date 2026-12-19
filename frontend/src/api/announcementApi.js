import api from './axios';
export const listAnnouncementsApi = () => api.get('/announcements');
export const createAnnouncementApi = (data) => api.post('/announcements', data);
export const updateAnnouncementApi = (id, data) => api.put(`/announcements/${id}`, data);
export const deleteAnnouncementApi = (id) => api.delete(`/announcements/${id}`);