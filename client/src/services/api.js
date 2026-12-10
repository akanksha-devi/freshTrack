import axios from 'axios';

const HOUSEHOLD_KEY = 'freshtrack.householdId';

// The active household id is kept in localStorage and read on every request, so there is a single
// source of truth and no timing gap between switching pantries and the next API call.
export const householdStorage = {
  get() { try { return localStorage.getItem(HOUSEHOLD_KEY); } catch { return null; } },
  set(id) { try { localStorage.setItem(HOUSEHOLD_KEY, id); } catch { /* storage unavailable */ } },
  clear() { try { localStorage.removeItem(HOUSEHOLD_KEY); } catch { /* storage unavailable */ } },
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  withCredentials: true, // send the httpOnly session cookie
  timeout: 15000,
});

// Pantry (and later recipe, waste, shopping...) requests carry the active household.
// The server still checks membership on every request; this header is only a request, never proof.
api.interceptors.request.use((config) => {
  const id = householdStorage.get();
  const url = config.url || '';
  if (id && !url.startsWith('/auth') && !url.startsWith('/households')) config.headers['x-household-id'] = id;
  return config;
});

// Contexts register callbacks so cross-cutting failures are handled in one place.
let onUnauthorized = null;
let onHouseholdLost = null;
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };
export const setHouseholdLostHandler = (fn) => { onHouseholdLost = fn; };

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || '';
    const status = err.response?.status;
    const code = err.response?.data?.error?.code;
    // 401 from /auth/* is a normal "wrong password" / "not logged in" answer, not an expired session.
    if (status === 401 && !url.startsWith('/auth/') && onUnauthorized) onUnauthorized();
    // The active household no longer exists for this user (for example they were removed from it).
    if (status === 404 && code === 'HOUSEHOLD_NOT_FOUND' && onHouseholdLost) onHouseholdLost();
    return Promise.reject(err);
  }
);

export function getErrorMessage(err) {
  const apiMessage = err?.response?.data?.error?.message;
  if (apiMessage) return apiMessage;
  if (err?.code === 'ECONNABORTED') return 'The server took too long to respond. Try again.';
  if (!err?.response) return 'Cannot reach the server. Check that the API is running.';
  return 'Something went wrong. Try again.';
}

// Turns the API's validation details into { fieldName: message } for inline form errors.
export function getFieldErrors(err) {
  const details = err?.response?.data?.error?.details;
  if (!Array.isArray(details)) return {};
  return Object.fromEntries(details.map((d) => [d.field, d.message]));
}

export default api;
