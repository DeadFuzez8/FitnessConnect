export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? '/api',
  isDev: import.meta.env.DEV,
  useMockApi: import.meta.env.VITE_USE_MOCK_API !== 'false',
  appVersion: __APP_VERSION__,
} as const;
