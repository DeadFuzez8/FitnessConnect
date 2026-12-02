import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { z } from 'zod';
import { publicUserSchema, type PublicUser } from '@/entities/user/model';

export interface SessionState {
  token: string | null;
  user: PublicUser | null;
}

const STORAGE_KEY = 'fitnessconnect:session';
const stored = z.object({ token: z.string(), user: publicUserSchema });

export function loadSession(storage: Pick<Storage, 'getItem'> = localStorage): SessionState {
  try {
    const parsed = stored.safeParse(JSON.parse(storage.getItem(STORAGE_KEY) ?? 'null'));
    return parsed.success ? parsed.data : { token: null, user: null };
  } catch {
    return { token: null, user: null };
  }
}

export function saveSession(
  state: SessionState,
  storage: Pick<Storage, 'setItem' | 'removeItem'> = localStorage,
) {
  if (state.token && state.user) {
    storage.setItem(STORAGE_KEY, JSON.stringify({ token: state.token, user: state.user }));
  } else {
    storage.removeItem(STORAGE_KEY);
  }
}

export const sessionSlice = createSlice({
  name: 'session',
  initialState: (): SessionState => ({ token: null, user: null }),
  reducers: {
    sessionStarted: (_state, action: PayloadAction<{ token: string; user: PublicUser }>) =>
      action.payload,
    sessionEnded: () => ({ token: null, user: null }),
  },
});

export const { sessionStarted, sessionEnded } = sessionSlice.actions;
