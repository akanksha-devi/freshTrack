import api from './api.js';

const unwrap = (r) => r.data.data;

// Ranked recipes for the active pantry (personal or household). Omit `dietary` to use the user's saved preferences.
export const match = (body = {}) => api.post('/recipes/match', body).then((r) => ({ recipes: r.data.data, meta: r.data.meta }));
export const get = (id) => api.get(`/recipes/${id}`).then(unwrap);
export const addFavorite = (id) => api.post(`/recipes/favorites/${id}`).then(unwrap);
export const removeFavorite = (id) => api.delete(`/recipes/favorites/${id}`).then(unwrap);
