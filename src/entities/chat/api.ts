import { z } from 'zod';
import { baseApi } from '@/shared/api/baseApi';
import {
  conversationSchema,
  messageSchema,
  type ChatMessage,
  type Conversation,
  type MessageInput,
} from './model';

const thread = (id: string) => `chat/${encodeURIComponent(id)}`;
const tags = (id: string) => [
  { type: 'Chat' as const, id },
  { type: 'Chat' as const, id: 'list' },
];

export const chatApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getConversations: build.query<Conversation[], void>({
      query: () => 'chat',
      responseSchema: z.array(conversationSchema),
      providesTags: [{ type: 'Chat', id: 'list' }],
    }),
    getMessages: build.query<ChatMessage[], string>({
      query: thread,
      responseSchema: z.array(messageSchema),
      providesTags: (_data, _error, id) => [{ type: 'Chat', id }],
    }),
    sendMessage: build.mutation<ChatMessage, { clientId: string; message: MessageInput }>({
      query: ({ clientId, message }) => ({ url: thread(clientId), method: 'POST', body: message }),
      responseSchema: messageSchema,
      invalidatesTags: (data, _error, { clientId }) => (data ? tags(clientId) : []),
    }),
    readMessages: build.mutation<{ updated: number }, { clientId: string; ids: string[] }>({
      query: ({ clientId, ids }) => ({
        url: `${thread(clientId)}/read`,
        method: 'POST',
        body: { ids },
      }),
      responseSchema: z.object({ updated: z.number().int().nonnegative() }),
      invalidatesTags: (data, _error, { clientId }) => (data ? tags(clientId) : []),
    }),
  }),
});

export const {
  useGetConversationsQuery,
  useGetMessagesQuery,
  useSendMessageMutation,
  useReadMessagesMutation,
} = chatApi;
export const CHAT_REFRESH_MS = 5000;
