import { toISODate } from '@/shared/lib/format';
import { hashPassword } from './password';
import { buildSeedData, DEMO_PASSWORD, TRAINER_USER_ID } from './seed';
import { DB_VERSION, dbStateSchema, type DbState, type UserRecord } from './state';
import type { BlobStore, TextStore } from './storage';

export const DB_KEY = `fitnessconnect:db:v${DB_VERSION}`;

export interface Clock {
  today(): string;
  now(): string;
}

export const systemClock: Clock = {
  today: () => toISODate(new Date()),
  now: () => new Date().toISOString(),
};

export class StorageFullError extends Error {
  constructor() {
    super('Хранилище браузера переполнено. Сбросьте демо-данные или удалите лишние фото.');
  }
}

const seedHashes = new Map<string, Promise<{ hash: string; salt: string }>>();
const seedHash = (userId: string) => {
  let hash = seedHashes.get(userId);
  if (!hash) {
    const salt = [...userId.padEnd(16, '_').slice(0, 16)]
      .map((c) => (c.charCodeAt(0) % 256).toString(16).padStart(2, '0'))
      .join('');
    hash = hashPassword(DEMO_PASSWORD, salt);
    seedHashes.set(userId, hash);
  }
  return hash;
};

export async function buildSeedState(today: string, now: string): Promise<DbState> {
  const seed = buildSeedData(today);
  const accounts: Array<Pick<UserRecord, 'id' | 'role' | 'email'>> = [
    { id: TRAINER_USER_ID, role: 'trainer', email: seed.trainer.email },
    ...seed.clients.map((c) => ({ id: c.userId, role: 'client' as const, email: c.email })),
  ];
  const users = await Promise.all(
    accounts.map(async (a) => {
      const { hash, salt } = await seedHash(a.id);
      return { ...a, passwordHash: hash, passwordSalt: salt, createdAt: now };
    }),
  );
  const { email: _trainerEmail, ...trainer } = seed.trainer;
  return {
    version: DB_VERSION,
    seededFor: today,
    users,
    sessions: [],
    passwordResets: [],
    trainers: [trainer],
    clients: seed.clients.map(({ email: _email, ...client }) => client),
    reports: seed.reports,
    comments: seed.comments,
    photos: [],
    categories: seed.categories,
    subcategories: seed.subcategories,
    dayPlans: seed.dayPlans,
    assignments: seed.assignments,
    messages: [],
  };
}

export class MockDatabase {
  readonly blobs: BlobStore;
  readonly clock: Clock;
  recovered = false;
  private state: DbState;
  private readonly text: TextStore;
  private raw: string | null;

  private constructor(
    text: TextStore,
    blobs: BlobStore,
    clock: Clock,
    state: DbState,
    raw: string | null,
  ) {
    this.text = text;
    this.blobs = blobs;
    this.clock = clock;
    this.state = state;
    this.raw = raw;
  }

  static async open(options: {
    text: TextStore;
    blobs: BlobStore;
    clock?: Clock;
  }): Promise<MockDatabase> {
    const clock = options.clock ?? systemClock;
    const raw = options.text.read(DB_KEY);
    let parsed: DbState | null = null;
    let recovered = false;
    if (raw !== null) {
      try {
        const result = dbStateSchema.safeParse(JSON.parse(raw));
        parsed = result.success ? result.data : null;
      } catch {
        parsed = null;
      }
      recovered = parsed === null;
    }
    const state = parsed ?? (await buildSeedState(clock.today(), clock.now()));
    const db = new MockDatabase(options.text, options.blobs, clock, state, raw);
    db.recovered = recovered;
    if (!parsed) db.persist();
    return db;
  }

  get data(): Readonly<DbState> {
    this.refresh();
    return this.state;
  }

  private refresh() {
    const raw = this.text.read(DB_KEY);
    if (raw === this.raw) return;
    this.raw = raw;
    if (raw === null) return;
    try {
      const result = dbStateSchema.safeParse(JSON.parse(raw));
      if (result.success) this.state = result.data;
    } catch {
      return;
    }
  }

  mutate<T>(fn: (draft: DbState) => T): T {
    const draft = structuredClone(this.data);
    const result = fn(draft);
    this.persist(draft);
    this.state = draft;
    return result;
  }

  async reset(): Promise<void> {
    this.state = await buildSeedState(this.clock.today(), this.clock.now());
    this.recovered = false;
    await this.blobs.clear();
    this.persist();
  }

  private persist(state: DbState = this.state) {
    try {
      const raw = JSON.stringify(state);
      this.text.write(DB_KEY, raw);
      this.raw = raw;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        throw new StorageFullError();
      }
      throw error;
    }
  }
}
