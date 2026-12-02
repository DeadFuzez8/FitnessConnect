import { z } from 'zod';
import type { RegistrationInput } from '@/entities/client/registration';
import {
  authResponseSchema,
  publicUserSchema,
  type recoveryContactSchema,
  type resetPasswordSchema,
  type AuthResponse,
  type LoginInput,
} from '@/entities/user/model';
import { baseApi } from '@/shared/api/baseApi';
import { sessionEnded, sessionStarted } from './model';

async function settled<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await promise;
  } catch {
    return null;
  }
}

const meSchema = z.object({ user: publicUserSchema });

export const sessionApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    requestPasswordReset: build.mutation<
      { code: string; expiresAt: string },
      z.input<typeof recoveryContactSchema>
    >({
      query: (body) => ({ url: 'auth/password-reset/request', method: 'POST', body }),
      responseSchema: z.object({ code: z.string(), expiresAt: z.iso.datetime() }),
    }),
    confirmPasswordReset: build.mutation<{ changed: true }, z.input<typeof resetPasswordSchema>>({
      query: (body) => ({ url: 'auth/password-reset/confirm', method: 'POST', body }),
      responseSchema: z.object({ changed: z.literal(true) }),
    }),
    login: build.mutation<AuthResponse, LoginInput>({
      query: (body) => ({ url: 'auth/login', method: 'POST', body }),
      responseSchema: authResponseSchema,
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const result = await settled(queryFulfilled);
        if (!result) return;
        dispatch(baseApi.util.resetApiState());
        dispatch(sessionStarted(result.data));
      },
    }),
    register: build.mutation<AuthResponse, RegistrationInput>({
      query: (body) => ({ url: 'auth/register', method: 'POST', body }),
      responseSchema: authResponseSchema,
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const result = await settled(queryFulfilled);
        if (!result) return;
        dispatch(baseApi.util.resetApiState());
        dispatch(sessionStarted(result.data));
      },
    }),
    me: build.query<z.infer<typeof meSchema>, void>({
      query: () => 'auth/me',
      responseSchema: meSchema,
      providesTags: ['Me'],
    }),
    logout: build.mutation<null, void>({
      query: () => ({ url: 'auth/logout', method: 'POST' }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await settled(queryFulfilled);
        dispatch(sessionEnded());
        dispatch(baseApi.util.resetApiState());
      },
    }),
    resetDemo: build.mutation<null, void>({
      query: () => ({ url: 'dev/reset', method: 'POST' }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        if (!(await settled(queryFulfilled))) return;
        dispatch(sessionEnded());
        dispatch(baseApi.util.resetApiState());
      },
    }),
  }),
});

export const {
  useRequestPasswordResetMutation,
  useConfirmPasswordResetMutation,
  useLoginMutation,
  useRegisterMutation,
  useMeQuery,
  useLogoutMutation,
  useResetDemoMutation,
} = sessionApi;
