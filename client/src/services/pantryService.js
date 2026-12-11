import api from './api.js';

const unwrap = (r) => r.data.data;

export const list = (params) =>
  api.get('/pantry/items', { params }).then((r) => ({ items: r.data.data, meta: r.data.meta }));
export const get = (id) => api.get(`/pantry/items/${id}`).then(unwrap);
export const create = (body) => api.post('/pantry/items', body).then(unwrap);
export const update = (id, body) => api.patch(`/pantry/items/${id}`, body).then(unwrap);
export const remove = (id) => api.delete(`/pantry/items/${id}`);
export const consume = (id, body) => api.post(`/pantry/items/${id}/consume`, body).then(unwrap);
export const summary = () => api.get('/pantry/summary').then(unwrap);
export const expiring = (params) => api.get('/pantry/expiring', { params }).then(unwrap);
export const history = (params) => api.get('/pantry/history', { params }).then((r) => ({ events: r.data.data, meta: r.data.meta }));
