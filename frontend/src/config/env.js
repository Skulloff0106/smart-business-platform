// Single place where environment variables are read.
export const config = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? '',
  aiBaseUrl: import.meta.env.VITE_AI_BASE_URL ?? '',
  useMocks: String(import.meta.env.VITE_USE_MOCKS ?? 'true') === 'true',
};
