import { OFFLINE_QUEUE_MAX_AGE_MS, OFFLINE_QUEUE_MAX_EVENTS } from './types';
import type { AnalyticsEventName, AnalyticsEventParams, QueuedAnalyticsEvent } from './types';
import { formatLocalDate } from './deviceMeta';

const DB_NAME = 'kiddoplay_analytics_db';
const DB_VERSION = 1;
const STORE_NAME = 'events';

export interface OfflineQueueOptions {
  maxEvents?: number;
  maxAgeMs?: number;
  now?: () => number;
}

export interface OfflineQueueBackend {
  add(event: Omit<QueuedAnalyticsEvent, 'id'>): Promise<number>;
  getAll(): Promise<QueuedAnalyticsEvent[]>;
  deleteIds(ids: number[]): Promise<void>;
  clear(): Promise<void>;
}

/** Pure in-memory backend used as fallback (private mode / Node tests). */
export class MemoryQueueBackend implements OfflineQueueBackend {
  private nextId = 1;
  private items: QueuedAnalyticsEvent[] = [];

  async add(event: Omit<QueuedAnalyticsEvent, 'id'>): Promise<number> {
    const id = this.nextId++;
    this.items.push({ ...event, id });
    return id;
  }

  async getAll(): Promise<QueuedAnalyticsEvent[]> {
    return this.items.map((item) => ({ ...item, params: { ...item.params } }));
  }

  async deleteIds(ids: number[]): Promise<void> {
    const drop = new Set(ids);
    this.items = this.items.filter((item) => item.id === undefined || !drop.has(item.id));
  }

  async clear(): Promise<void> {
    this.items = [];
  }
}

/** IndexedDB-backed queue kept completely separate from localStorage game saves. */
export class IndexedDbQueueBackend implements OfflineQueueBackend {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private openDb(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;
    this.dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, {
            keyPath: 'id',
            autoIncrement: true,
          });
          store.createIndex('recordedAt', 'recordedAt', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'));
    });
    return this.dbPromise;
  }

  async add(event: Omit<QueuedAnalyticsEvent, 'id'>): Promise<number> {
    const db = await this.openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).add(event);
      req.onsuccess = () => resolve(Number(req.result));
      req.onerror = () => reject(req.error ?? new Error('IndexedDB add failed'));
    });
  }

  async getAll(): Promise<QueuedAnalyticsEvent[]> {
    const db = await this.openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as QueuedAnalyticsEvent[]) ?? []);
      req.onerror = () => reject(req.error ?? new Error('IndexedDB getAll failed'));
    });
  }

  async deleteIds(ids: number[]): Promise<void> {
    if (ids.length === 0) return;
    const db = await this.openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      for (const id of ids) {
        store.delete(id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB delete failed'));
    });
  }

  async clear(): Promise<void> {
    const db = await this.openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB clear failed'));
    });
  }
}

export class OfflineAnalyticsQueue {
  private backend: OfflineQueueBackend;
  private fallback: MemoryQueueBackend | null = null;
  private maxEvents: number;
  private maxAgeMs: number;
  private now: () => number;
  private droppedTotal = 0;

  constructor(backend?: OfflineQueueBackend, options: OfflineQueueOptions = {}) {
    this.backend =
      backend ??
      (typeof indexedDB !== 'undefined' ? new IndexedDbQueueBackend() : new MemoryQueueBackend());
    this.maxEvents = options.maxEvents ?? OFFLINE_QUEUE_MAX_EVENTS;
    this.maxAgeMs = options.maxAgeMs ?? OFFLINE_QUEUE_MAX_AGE_MS;
    this.now = options.now ?? (() => Date.now());
  }

  private activeBackend(): OfflineQueueBackend {
    return this.fallback ?? this.backend;
  }

  private async safeRun<T>(fn: (b: OfflineQueueBackend) => Promise<T>, defaultValue: T): Promise<T> {
    try {
      return await fn(this.activeBackend());
    } catch {
      if (!this.fallback) {
        this.fallback = new MemoryQueueBackend();
        try {
          return await fn(this.fallback);
        } catch {
          return defaultValue;
        }
      }
      return defaultValue;
    }
  }

  async enqueue(
    name: AnalyticsEventName,
    params: AnalyticsEventParams,
    recordedAt: number = this.now()
  ): Promise<void> {
    const localDate = formatLocalDate(new Date(recordedAt));
    await this.safeRun(async (b) => {
      await b.add({ name, params: { ...params }, recordedAt, localDate });
      await this.enforceLimitsOn(b, this.now());
    }, undefined);
  }

  private async enforceLimitsOn(b: OfflineQueueBackend, nowMs: number): Promise<number> {
    const all = await b.getAll();
    const cutoff = nowMs - this.maxAgeMs;
    const toDelete: number[] = [];
    const valid: QueuedAnalyticsEvent[] = [];

    for (const item of all) {
      if (item.recordedAt < cutoff) {
        if (item.id !== undefined) toDelete.push(item.id);
      } else {
        valid.push(item);
      }
    }

    if (valid.length > this.maxEvents) {
      valid.sort((a, bItem) => a.recordedAt - bItem.recordedAt || (a.id ?? 0) - (bItem.id ?? 0));
      const overflow = valid.length - this.maxEvents;
      for (let i = 0; i < overflow; i += 1) {
        const id = valid[i]?.id;
        if (id !== undefined) toDelete.push(id);
      }
    }

    if (toDelete.length > 0) {
      await b.deleteIds(toDelete);
      this.droppedTotal += toDelete.length;
    }
    return toDelete.length;
  }

  /** Prunes stale (>maxAgeMs) events and returns remaining valid events sorted oldest-first. */
  async drainReadyList(): Promise<{ events: QueuedAnalyticsEvent[]; droppedCount: number }> {
    const nowMs = this.now();
    return this.safeRun(
      async (b) => {
        await this.enforceLimitsOn(b, nowMs);
        const events = await b.getAll();
        events.sort((a, bItem) => a.recordedAt - bItem.recordedAt || (a.id ?? 0) - (bItem.id ?? 0));
        const droppedCount = this.droppedTotal;
        this.droppedTotal = 0;
        return { events, droppedCount };
      },
      { events: [], droppedCount: 0 }
    );
  }

  async removeIds(ids: number[]): Promise<void> {
    await this.safeRun((b) => b.deleteIds(ids), undefined);
  }

  async count(): Promise<number> {
    return this.safeRun(async (b) => (await b.getAll()).length, 0);
  }

  async clear(): Promise<void> {
    this.droppedTotal = 0;
    await this.safeRun((b) => b.clear(), undefined);
  }
}
