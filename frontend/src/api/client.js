
import axios from 'axios';
import { config } from '../config/env.js';

export const api = axios.create({
  baseURL: config.apiBaseUrl,
  timeout: 15000,
});

export const aiApi = axios.create({
  baseURL: config.aiBaseUrl,
  timeout: 30000,
});

// Attach the stored token only when the request
// does not already contain an Authorization header.
const attachToken = (req) => {
  const url = String(req.url ?? '');

  // Login and registration must not use an old token.
  if (
    url === '/login' ||
    url.endsWith('/login') ||
    url === '/register' ||
    url.endsWith('/register')
  ) {
    return req;
  }

  const existingAuthorization =
    req.headers?.Authorization ??
    req.headers?.authorization;

  // Preserve an explicitly supplied token.
  if (existingAuthorization) {
    return req;
  }

  const token = localStorage.getItem('sbp_token');

  if (token) {
    if (typeof req.headers?.set === 'function') {
      req.headers.set('Authorization', `Bearer ${token}`);
    } else {
      req.headers = {
        ...req.headers,
        Authorization: `Bearer ${token}`,
      };
    }
  }

  return req;
};

api.interceptors.request.use(attachToken);
aiApi.interceptors.request.use(attachToken);

// Return readable backend error messages.
const toMessage = (err) => {
  const message =
    err.response?.data?.message ??
    err.response?.data?.error?.message ??
    err.message ??
    'An unexpected API error occurred.';

  return Promise.reject(new Error(message));
};

api.interceptors.response.use(
  (response) => response,
  toMessage
);

aiApi.interceptors.response.use(
  (response) => response,
  toMessage
);
