export interface TextStore {
  read(key: string): string | null;
  write(key: string, value: string): void;
  remove(key: string): void;
}

export interface StoredBlob {
  type: string;
  bytes: ArrayBuffer;
}

export interface BlobStore {
  put(id: string, blob: StoredBlob): Promise<void>;
  get(id: string): Promise<StoredBlob | null>;
  delete(id: string): Promise<void>;
  clear(): Promise<void>;
}

export const localTextStore = (storage: Storage = localStorage): TextStore => ({
  read: (key) => storage.getItem(key),
  write: (key, value) => storage.setItem(key, value),
  remove: (key) => storage.removeItem(key),
});

export function memoryTextStore(initial: Record<string, string> = {}): TextStore & {
  dump(): Record<string, string>;
} {
  const data = new Map(Object.entries(initial));
  return {
    read: (key) => data.get(key) ?? null,
    write: (key, value) => void data.set(key, value),
    remove: (key) => void data.delete(key),
    dump: () => Object.fromEntries(data),
  };
}

export function memoryBlobStore(): BlobStore {
  const data = new Map<string, StoredBlob>();
  return {
    put: async (id, blob) => void data.set(id, { type: blob.type, bytes: blob.bytes.slice(0) }),
    get: async (id) => data.get(id) ?? null,
    delete: async (id) => void data.delete(id),
    clear: async () => data.clear(),
  };
}

const DB_NAME = 'fitnessconnect-photos';
const STORE = 'photos';

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Ошибка IndexedDB'));
  });
}

export function indexedDbBlobStore(factory: IDBFactory = indexedDB): BlobStore {
  let opened: Promise<IDBDatabase> | null = null;
  const open = () => {
    opened ??= new Promise<IDBDatabase>((resolve, reject) => {
      const req = factory.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('IndexedDB недоступна'));
    });
    return opened;
  };
  const store = async (mode: IDBTransactionMode) =>
    (await open()).transaction(STORE, mode).objectStore(STORE);

  return {
    put: async (id, blob) => void (await request((await store('readwrite')).put(blob, id))),
    get: async (id) => ((await request((await store('readonly')).get(id))) as StoredBlob) ?? null,
    delete: async (id) => void (await request((await store('readwrite')).delete(id))),
    clear: async () => void (await request((await store('readwrite')).clear())),
  };
}
