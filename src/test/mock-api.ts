import { DEMO_TODAY } from '@/mocks/db/seed';
import { MockDatabase, type Clock } from '@/mocks/db/database';
import { memoryBlobStore, memoryTextStore, type TextStore } from '@/mocks/db/storage';
import { createMockApi } from '@/mocks/api/handlers';
import { readFaults } from '@/mocks/api/router';
import { env } from '@/shared/config/env';

export const testClock: Clock = {
  today: () => DEMO_TODAY,
  now: () => `${DEMO_TODAY}T09:00:00.000Z`,
};

let text: TextStore & { dump(): Record<string, string> } = memoryTextStore();
let db: Promise<MockDatabase> | null = null;

export const testDb = () =>
  (db ??= MockDatabase.open({ text, blobs: memoryBlobStore(), clock: testClock }));

export function resetTestDb() {
  text = memoryTextStore();
  db = null;
}

export const testTextStore = () => text;

export const mockApiHandlers = createMockApi({
  baseUrl: env.apiBaseUrl,
  db: testDb,
  faults: () => readFaults(text),
});
