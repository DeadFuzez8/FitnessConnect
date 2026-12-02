import { render, type RenderOptions } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router';
import { makeStore, type AppStore } from '@/app/store';
import { sessionApi } from '@/entities/session/api';
import { ACCOUNTS } from './api-client';

interface Options extends Omit<RenderOptions, 'wrapper'> {
  store?: AppStore;
}

export async function signedInStore(role: 'client' | 'trainer') {
  const store = makeStore();
  await store
    .dispatch(
      sessionApi.endpoints.login.initiate({
        email: role === 'trainer' ? ACCOUNTS.trainer : ACCOUNTS.anna,
        password: 'demo2026',
      }),
    )
    .unwrap();
  return store;
}

export function renderWithStore(
  ui: ReactElement,
  { store = makeStore(), ...options }: Options = {},
) {
  function Wrapper({ children }: { children: ReactNode }) {
    return <Provider store={store}>{children}</Provider>;
  }
  return { store, ...render(ui, { wrapper: Wrapper, ...options }) };
}

export function renderRoutes(routes: RouteObject[], initialPath = '/', options: Options = {}) {
  const router = createMemoryRouter(routes, { initialEntries: [initialPath] });
  return { router, ...renderWithStore(<RouterProvider router={router} />, options) };
}
