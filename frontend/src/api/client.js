import axios from 'axios';
import { config } from '../config/env.js';

export const api = axios.create({ baseURL: config.apiBaseUrl, timeout: 15000 });
export const aiApi = axios.create({ baseURL: config.aiBaseUrl, timeout: 30000 });

const attachToken = (req) => {
  const token = localStorage.getItem('sbp_token');
  if (token) req.headers.Authorization = `Bearer ${token}`;
  return req;
};
api.interceptors.request.use(attachToken);
aiApi.interceptors.request.use(attachToken);

// Turns any backend error into a readable message for the UI.
const toMessage = (err) => Promise.reject(new Error(err.response?.data?.message ?? err.response?.data?.error?.message ?? err.message));
api.interceptors.response.use((r) => r, toMessage);
aiApi.interceptors.response.use((r) => r, toMessage);
