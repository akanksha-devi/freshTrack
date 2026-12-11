import api from './api.js';

export const get = (params) => api.get('/rescue', { params }).then((r) => r.data.data);
