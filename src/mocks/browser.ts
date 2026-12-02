import { setupWorker } from 'msw/browser';
import { env } from '@/shared/config/env';
import { MockDatabase } from './db/database';
import { indexedDbBlobStore, localTextStore } from './db/storage';
import { createMockApi } from './api/handlers';
import { readFaults } from './api/router';

export const LATENCY_KEY = 'fitnessconnect:mock-latency';

function latency() {
  const fixed = localStorage.getItem(LATENCY_KEY);
  if (fixed !== null && Number.isFinite(Number(fixed))) return Number(fixed);
  return 200 + Math.round(Math.random() * 400);
}

let db: Promise<MockDatabase> | null = null;

export async function startMockApi() {
  const text = localTextStore();
  const worker = setupWorker(
    ...createMockApi({
      baseUrl: env.apiBaseUrl,
      db: () => (db ??= MockDatabase.open({ text, blobs: indexedDbBlobStore() })),
      latency,
      faults: () => readFaults(text),
    }),
  );
  await worker.start({
    onUnhandledRequest: 'bypass',
    quiet: true,
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
  });
}
