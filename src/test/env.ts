import type { env as realEnv } from '@/shared/config/env';

export const env: typeof realEnv = {
  apiBaseUrl: 'http://localhost/api',
  isDev: false,
  useMockApi: true,
  appVersion: '0.0.0-test',
};
