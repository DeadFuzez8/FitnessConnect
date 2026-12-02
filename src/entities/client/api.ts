import { z } from 'zod';
import { baseApi } from '@/shared/api/baseApi';
import { clientSchema, type Client, type ClientUpdate } from './model';
import { clientListItemSchema, type ClientListItem, type ClientTab } from './status';

export const clientApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getClients: build.query<ClientListItem[], { tab: ClientTab; q?: string }>({
      query: ({ tab, q }) => ({ url: 'clients', params: { tab, ...(q ? { q } : {}) } }),
      responseSchema: z.array(clientListItemSchema),
      providesTags: ['ClientList'],
    }),
    getClient: build.query<Client, string>({
      query: (id) => `clients/${encodeURIComponent(id)}`,
      responseSchema: clientSchema,
      providesTags: (_r, _e, id) => [{ type: 'Client', id }],
    }),
    setStarred: build.mutation<Client, { id: string; starred: boolean }>({
      query: ({ id, starred }) => ({
        url: `clients/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body: { starred },
      }),
      responseSchema: clientSchema,
      invalidatesTags: (_r, _e, { id }) => [
        'ClientList',
        { type: 'Client', id },
        { type: 'Chat', id: 'list' },
      ],
    }),
    markReportsSeen: build.mutation<
      { updated: number },
      string | { clientId: string; reportIds: string[] }
    >({
      query: (target) => ({
        url: `clients/${encodeURIComponent(typeof target === 'string' ? target : target.clientId)}/seen`,
        method: 'POST',
        ...(typeof target === 'string' ? {} : { body: { reportIds: target.reportIds } }),
      }),
      responseSchema: z.object({ updated: z.number().int() }),
      invalidatesTags: (result, _error, target) =>
        result
          ? [
              'ClientList',
              { type: 'Report', id: typeof target === 'string' ? target : target.clientId },
            ]
          : [],
    }),
    getMyProfile: build.query<Client, void>({
      query: () => 'me/profile',
      responseSchema: clientSchema,
      providesTags: ['Me'],
    }),
    updateMyProfile: build.mutation<Client, ClientUpdate>({
      query: (body) => ({ url: 'me/profile', method: 'PATCH', body }),
      responseSchema: clientSchema,
      invalidatesTags: ['Me', 'ClientList'],
    }),
  }),
});

export const {
  useGetClientsQuery,
  useGetClientQuery,
  useSetStarredMutation,
  useMarkReportsSeenMutation,
  useGetMyProfileQuery,
  useUpdateMyProfileMutation,
} = clientApi;
