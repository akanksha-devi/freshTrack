import api from './api.js';

export const register = (body) => api.post('/auth/register', body).then((r) => r.data.data.user);
export const login = (body) => api.post('/auth/login', body).then((r) => r.data.data.user);
export const logout = () => api.post('/auth/logout');
export const me = () => api.get('/auth/me').then((r) => r.data.data.user);
export const updateMe = (body) => api.patch('/auth/me', body).then((r) => r.data.data.user);
