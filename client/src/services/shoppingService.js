import api from './api.js';

const unwrap = (r) => r.data.data;

export const list = () => api.get('/shopping-list').then(unwrap);
export const suggestions = () => api.get('/shopping-list/suggestions').then(unwrap);
export const create = (body) => api.post('/shopping-list', body).then(unwrap);
export const update = (id, body) => api.patch(`/shopping-list/${id}`, body).then(unwrap);
export const remove = (id) => api.delete(`/shopping-list/${id}`);
export const purchase = (id, body) => api.post(`/shopping-list/${id}/purchase`, body).then(unwrap);
