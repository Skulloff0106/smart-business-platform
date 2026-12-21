// Keep browser API URLs consistent even if .env omits the /api suffix.
const normalizeApiBase = (value) => {
  const base = String(value || 'http://localhost:8000').trim().replace(/\/+$/, '');
  return base.endsWith('/api') ? base : `${base}/api`;
};

const normalizeServiceBase = (value, fallback) =>
  String(value || fallback).trim().replace(/\/+$/, '');

export const config = {
  apiBaseUrl: normalizeApiBase(import.meta.env.VITE_API_BASE_URL),
  aiBaseUrl: normalizeServiceBase(import.meta.env.VITE_AI_BASE_URL, 'http://localhost:8001'),
  useMocks: String(import.meta.env.VITE_USE_MOCKS ?? 'false').toLowerCase() === 'true',
};
