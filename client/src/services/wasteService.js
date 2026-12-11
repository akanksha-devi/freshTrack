import api from './api.js';

const unwrap = (r) => r.data.data;

export const create = (body) => api.post('/waste', body).then(unwrap);
export const list = (params) => api.get('/waste', { params }).then((r) => ({ entries: r.data.data, meta: r.data.meta }));
export const summary = (params) => api.get('/waste/summary', { params }).then(unwrap);
