import api from './axios';

export const createTaskApi = (data) => api.post('/tasks', data);
export const listTasksApi = (params) => api.get('/tasks', { params });
export const myTasksApi = () => api.get('/tasks/my');
export const teamTasksApi = () => api.get('/tasks/team');
export const getTaskApi = (id) => api.get(`/tasks/${id}`);
export const updateTaskApi = (id, data) => api.put(`/tasks/${id}`, data);
export const updateStatusApi = (id, data) => api.patch(`/tasks/${id}/status`, data);
export const reviewTaskApi = (id, data) => api.patch(`/tasks/${id}/review`, data);
export const cancelTaskApi = (id) => api.patch(`/tasks/${id}/cancel`);
export const deleteTaskApi = (id) => api.delete(`/tasks/${id}`);
export const addCommentApi = (id, data) => api.post(`/tasks/${id}/comments`, data);
export const uploadAttachmentsApi = (id, formData) =>
  api.post(`/tasks/${id}/attachments`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });