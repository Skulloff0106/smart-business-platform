import axios from 'axios';
import { config } from '../config/env.js';

export const api = axios.create({
  baseURL: config.apiBaseUrl,
  timeout: 15000,
});

const attachToken = (request) => {
  const token = localStorage.getItem('sbp_token');
  if (token) {
    request.headers.Authorization = `Bearer ${token}`;
  }
  return request;
};

api.interceptors.request.use(attachToken);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ??
      error.response?.data?.error?.message ??
      error.message ??
      'Request failed';
    return Promise.reject(new Error(message));
  },
);
