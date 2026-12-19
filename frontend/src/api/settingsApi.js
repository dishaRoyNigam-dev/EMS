import api from './axios';
export const getSettingsApi = () => api.get('/settings');
export const updateSettingsApi = (data) => api.put('/settings', data);