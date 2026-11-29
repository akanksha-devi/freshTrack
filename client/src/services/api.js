import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  withCredentials: true, // send the httpOnly session cookie
  timeout: 15000,
});

// AuthContext registers a callback so an expired session anywhere logs the user out cleanly.
let onUnauthorized = null;
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || '';
    // 401 from /auth/* is a normal "wrong password" / "not logged in" answer, not an expired session.
    if (err.response?.status === 401 && !url.startsWith('/auth/') && onUnauthorized) onUnauthorized();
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
