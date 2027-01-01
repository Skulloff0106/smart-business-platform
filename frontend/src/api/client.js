import axios from 'axios';
import { config } from '../config/env.js';

export const api = axios.create({ baseURL: config.apiBaseUrl, timeout: 15000 });
export const aiApi = axios.create({ baseURL: config.aiBaseUrl, timeout: 30000 });

const attachToken = (req) => {
  const existing = req.headers?.get
    ? req.headers.get('Authorization')
    : (req.headers?.Authorization || req.headers?.authorization);

  if (existing) return req;

  const token = localStorage.getItem('sbp_token')?.trim();
  if (token) {
    if (req.headers?.set) req.headers.set('Authorization', `Bearer ${token}`);
    else req.headers.Authorization = `Bearer ${token}`;
  }

  return req;
};

api.interceptors.request.use(attachToken);

// Extract a useful message from JSON responses, including PHP output
// that contains a warning before the JSON body.
const getErrorMessage = (err) => {
  const responseData = err.response?.data;

  if (responseData && typeof responseData === 'object') {
    return (
      responseData.message ||
      responseData.error?.message ||
      err.message ||
      'The request failed.'
    );
  }

  if (typeof responseData === 'string') {
    const start = responseData.indexOf('{');
    const end = responseData.lastIndexOf('}');

    if (start !== -1 && end >= start) {
      try {
        const parsed = JSON.parse(responseData.substring(start, end + 1));
        if (parsed.message || parsed.error?.message) {
          return parsed.message || parsed.error.message;
        }
      } catch {
        // Fall through to the standard request error.
      }
    }
  }

  return err.message || 'The request failed.';
};

const toMessage = (err) => Promise.reject(
  new Error(getErrorMessage(err))
);

api.interceptors.response.use((response) => response, toMessage);
aiApi.interceptors.response.use((response) => response, toMessage);