import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import { loadSession, saveSession, sessionSlice } from '@/entities/session/model';
import { baseApi } from '@/shared/api/baseApi';

const rootReducer = combineReducers({
  session: sessionSlice.reducer,
  [baseApi.reducerPath]: baseApi.reducer,
});

export type RootState = ReturnType<typeof rootReducer>;

export function makeStore(preloadedState?: Partial<RootState>) {
  const store = configureStore({
    reducer: rootReducer,
    middleware: (getDefault) => getDefault().concat(baseApi.middleware),
    preloadedState: { session: loadSession(), ...preloadedState },
  });
  setupListeners(store.dispatch);
  let saved = store.getState().session;
  store.subscribe(() => {
    const current = store.getState().session;
    if (current !== saved) {
      saved = current;
      saveSession(current);
    }
  });
  return store;
}

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];
