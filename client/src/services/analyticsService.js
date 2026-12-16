import api from './api.js';

const unwrap = (r) => r.data.data;

export const wasteTrends = (params) => api.get('/analytics/waste-trends', { params }).then(unwrap);
export const consumption = (params) => api.get('/analytics/consumption', { params }).then(unwrap);
export const expiry = () => api.get('/analytics/expiry').then(unwrap);
