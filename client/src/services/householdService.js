import api from './api.js';

const unwrap = (r) => r.data.data;

export const list = () => api.get('/households').then(unwrap);
export const get = (id) => api.get(`/households/${id}`).then(unwrap);
export const create = (name) => api.post('/households', { name }).then(unwrap);
export const rename = (id, name) => api.patch(`/households/${id}`, { name }).then(unwrap);

export const invitations = (id) => api.get(`/households/${id}/invitations`).then(unwrap);
export const invite = (id, body) => api.post(`/households/${id}/invitations`, body).then(unwrap);
export const revokeInvitation = (id, invitationId) => api.delete(`/households/${id}/invitations/${invitationId}`);
export const accept = (token) => api.post('/households/invitations/accept', { token }).then(unwrap);

export const changeRole = (id, userId, role) => api.patch(`/households/${id}/members/${userId}`, { role }).then(unwrap);
export const removeMember = (id, userId) => api.delete(`/households/${id}/members/${userId}`);
