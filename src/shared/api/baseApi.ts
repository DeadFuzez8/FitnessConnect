import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { env } from '@/shared/config/env';

interface StateWithSession {
  session?: { token: string | null };
}

export const API_TAGS = [
  'Me',
  'Trainer',
  'Client',
  'ClientList',
  'Report',
  'Comment',
  'Category',
  'DayPlan',
  'Assignment',
  'Chat',
] as const;

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: env.apiBaseUrl,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as StateWithSession).session?.token;
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: API_TAGS,
  catchSchemaFailure: (error) => ({
    status: 'CUSTOM_ERROR' as const,
    error: `Ответ сервера не соответствует контракту: ${error.message}`,
  }),
  endpoints: () => ({}),
});
