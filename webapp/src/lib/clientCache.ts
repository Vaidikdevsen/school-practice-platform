/*
 * Client-Side Stale-While-Revalidate (SWR) Cache & Page Sync Manager.
 *
 * When a user revisits the same webpage after 2-3 minutes:
 * 1. `getCached<T>(key)` synchronously returns the cached page state from memory or localStorage
 *    so the page renders immediately without a loading skeleton.
 * 2. `swrFetch<T>(key, fetcher, options)` serves the cached value immediately and triggers a
 *    background sync with the server, calling `onUpdate(freshData)` and broadcasting a sync event
 *    as soon as the latest server response arrives.
 * 3. Concurrent requests for the same key are deduplicated in-flight.
 * 4. Mutations immediately update or invalidate matching cache keys/prefixes.
 */

export const CACHE_SYNC_EVENT = "boardprep:cache-sync";
const STORAGE_PREFIX = "bp.swr.v1:";

/*
 * Every cache entry is namespaced by the signed-in user. Without this, a second user
 * on the same browser could read the previous user's profile, results and mocks.
 */
let activeCacheScope = "anon";

export function setCacheScope(scope: string | null | undefined) {
  const cleaned = (scope ?? "").trim().replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80);
  activeCacheScope = cleaned || "anon";
}

export function getCacheScope(): string {
  return activeCacheScope;
}

function scopedKey(key: string): string {
  return `${activeCacheScope}:${key}`;
}

/** Default fresh window: 2.5 minutes (150_000 ms). */
export const DEFAULT_FRESH_TTL_MS = 150 * 1000;
/** Default max stale window: 30 minutes (1_800_000 ms) so revisiting after 2-3 mins always has cached data. */
export const DEFAULT_STALE_TTL_MS = 30 * 60 * 1000;
/** Minimum interval between background revalidations for the same key unless forced (10 seconds). */
const DEFAULT_MIN_REVALIDATE_MS = 10 * 1000;

export type ClientCacheEntry<T = unknown> = {
  data: T;
  updatedAt: number;
  freshUntil: number;
  staleUntil: number;
};

export type SwrOptions<T> = {
  /** Freshness window in ms (default: 150_000 = 2.5 mins) */
  ttlMs?: number;
  /** Maximum age to keep serving stale data while syncing (default: 30 mins) */
  staleTtlMs?: number;
  /** Minimum ms between background syncs for the same key (default: 10_000 = 10s) */
  minRevalidateIntervalMs?: number;
  /** Callback fired when background sync brings updated data from the server */
  onUpdate?: (fresh: T) => void;
  /** Force network fetch and wait for fresh data */
  forceNetwork?: boolean;
  /** Persist this cache entry in localStorage across page reloads (default: true) */
  persist?: boolean;
};

const memoryCache = new Map<string, ClientCacheEntry>();
const inFlightRequests = new Map<string, Promise<any>>();
const lastRevalidateAttempt = new Map<string, number>();

/*
 * Private data and short-lived credentials stay in memory only. This cache used to write
 * every entry to localStorage for 30 minutes, so private results, doubts, admin lists and
 * signed URLs survived reloads (and were readable by any script on the origin). Public
 * school content (announcements, papers, revision lists) still persists.
 */
const MEMORY_ONLY_PREFIXES = [
  "auth:",
  "admin:",
  "profile:",
  "profile:user:",
  "results:",
  "attempt:",
  "attempts:",
  "doubts:",
  "tutor:",
  "pyqs:signed:",
  "revision:signed:",
  "revision:pdf:",
];

function logicalKey(scoped: string): string {
  const i = scoped.indexOf(":");
  return i === -1 ? scoped : scoped.slice(i + 1);
}

const isMemoryOnly = (scoped: string) =>
  MEMORY_ONLY_PREFIXES.some((p) => logicalKey(scoped).startsWith(p));

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function readFromStorage<T>(key: string): ClientCacheEntry<T> | null {
  if (!isBrowser() || isMemoryOnly(key)) return null;
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ClientCacheEntry<T>;
    if (!parsed || typeof parsed.updatedAt !== "number" || parsed.data === undefined) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeToStorage<T>(key: string, entry: ClientCacheEntry<T>) {
  if (!isBrowser() || isMemoryOnly(key)) return;
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(entry));
  } catch {
    // If localStorage is full, prune oldest bp.swr.v1: keys
    try {
      const swrKeys: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(STORAGE_PREFIX)) swrKeys.push(k);
      }
      swrKeys.slice(0, Math.ceil(swrKeys.length / 2)).forEach((k) => localStorage.removeItem(k));
      localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(entry));
    } catch {
      // ignore storage quota errors
    }
  }
}

/**
 * Synchronously reads cached data for `key` if present and within `staleUntil`.
 * Ideal for `useState(() => getCached(key))` so revisited pages render immediately.
 */
export function getCachedEntry<T>(key: string, now = Date.now()): ClientCacheEntry<T> | null {
  return getCachedEntryRaw<T>(scopedKey(key), now);
}

function getCachedEntryRaw<T>(key: string, now: number): ClientCacheEntry<T> | null {
  let entry = memoryCache.get(key) as ClientCacheEntry<T> | undefined;
  if (!entry) {
    const stored = readFromStorage<T>(key);
    if (stored) {
      entry = stored;
      memoryCache.set(key, stored);
    }
  }
  if (!entry) return null;
  if (now > entry.staleUntil) {
    memoryCache.delete(key);
    if (isBrowser()) {
      try {
        localStorage.removeItem(STORAGE_PREFIX + key);
      } catch {}
    }
    return null;
  }
  return entry;
}

export function getCached<T>(key: string): T | null {
  const entry = getCachedEntry<T>(key);
  return entry ? entry.data : null;
}

/**
 * Saves data into the client cache and notifies any listening components.
 */
export function setCached<T>(
  key: string,
  data: T,
  options?: { ttlMs?: number; staleTtlMs?: number; persist?: boolean; silent?: boolean }
): ClientCacheEntry<T> {
  return setCachedRaw(scopedKey(key), data, options, key);
}

function setCachedRaw<T>(
  key: string,
  data: T,
  options?: { ttlMs?: number; staleTtlMs?: number; persist?: boolean; silent?: boolean },
  eventKey = key
): ClientCacheEntry<T> {
  const now = Date.now();
  const ttlMs = options?.ttlMs ?? DEFAULT_FRESH_TTL_MS;
  const staleTtlMs = options?.staleTtlMs ?? DEFAULT_STALE_TTL_MS;
  const entry: ClientCacheEntry<T> = {
    data,
    updatedAt: now,
    freshUntil: now + ttlMs,
    staleUntil: now + ttlMs + staleTtlMs,
  };
  memoryCache.set(key, entry);
  if (options?.persist !== false) {
    writeToStorage(key, entry);
  }
  if (!options?.silent && isBrowser()) {
    window.dispatchEvent(
      new CustomEvent(CACHE_SYNC_EVENT, { detail: { key: eventKey, data, updatedAt: now } })
    );
  }
  return entry;
}

/**
 * Invalidates specific keys or key prefixes for the active user from both memory and localStorage.
 */
export function invalidateClientCache(...prefixesOrKeys: string[]) {
  const prefixes = prefixesOrKeys.map((p) => scopedKey(p));
  for (const k of Array.from(memoryCache.keys())) {
    if (prefixes.some((p) => k === p || k.startsWith(p))) {
      memoryCache.delete(k);
      lastRevalidateAttempt.delete(k);
    }
  }
  if (isBrowser()) {
    try {
      const toRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const storageKey = localStorage.key(i);
        if (!storageKey || !storageKey.startsWith(STORAGE_PREFIX)) continue;
        const logicalKey = storageKey.slice(STORAGE_PREFIX.length);
        if (prefixes.some((p) => logicalKey === p || logicalKey.startsWith(p))) {
          toRemove.push(storageKey);
        }
      }
      toRemove.forEach((k) => localStorage.removeItem(k));
    } catch {}
  }
}

/**
 * Wipes every cached entry for every user. Called on sign-out (and when a session is
 * discarded) so a second student on the same device never sees the first one's data.
 */
export function clearClientCache() {
  memoryCache.clear();
  inFlightRequests.clear();
  lastRevalidateAttempt.clear();
  if (!isBrowser()) return;
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const storageKey = localStorage.key(i);
      if (storageKey && storageKey.startsWith(STORAGE_PREFIX)) toRemove.push(storageKey);
    }
    toRemove.forEach((k) => localStorage.removeItem(k));
  } catch {}
}

function hasDataChanged(prev: unknown, next: unknown): boolean {
  try {
    return JSON.stringify(prev) !== JSON.stringify(next);
  } catch {
    return true;
  }
}

/**
 * Executes a deduplicated network fetch and updates the cache.
 */
async function revalidateKey<T>(
  key: string,
  fetcher: () => Promise<T>,
  options?: SwrOptions<T>
): Promise<T> {
  const cacheKey = scopedKey(key);
  const existing = inFlightRequests.get(cacheKey) as Promise<T> | undefined;
  if (existing) {
    return existing.then((fresh) => {
      options?.onUpdate?.(fresh);
      return fresh;
    });
  }

  lastRevalidateAttempt.set(cacheKey, Date.now());

  const promise = (async () => {
    try {
      const prevEntry = getCachedEntryRaw<T>(cacheKey, Date.now());
      const fresh = await fetcher();
      const changed = !prevEntry || hasDataChanged(prevEntry.data, fresh);
      setCachedRaw(
        cacheKey,
        fresh,
        {
          ttlMs: options?.ttlMs,
          staleTtlMs: options?.staleTtlMs,
          persist: options?.persist,
          silent: !changed,
        },
        key
      );
      if (changed || options?.forceNetwork) {
        options?.onUpdate?.(fresh);
      }
      return fresh;
    } finally {
      inFlightRequests.delete(cacheKey);
    }
  })();

  inFlightRequests.set(cacheKey, promise);
  return promise;
}

/**
 * Stale-While-Revalidate data loader:
 * - If cached data exists (e.g. user visited the page 2-3 minutes ago), returns the cached data
 *   immediately and syncs with the server in the background, calling `options.onUpdate(fresh)`
 *   when the server responds.
 * - If no cached data exists (or `forceNetwork: true`), awaits the network fetch, caches the result,
 *   and returns it.
 */
export async function swrFetch<T>(
  key: string,
  fetcher: () => Promise<T>,
  options?: SwrOptions<T>
): Promise<T> {
  const now = Date.now();
  const cacheKey = scopedKey(key);
  const cached = getCachedEntryRaw<T>(cacheKey, now);

  if (cached && !options?.forceNetwork) {
    const minInterval = options?.minRevalidateIntervalMs ?? DEFAULT_MIN_REVALIDATE_MS;
    const lastAttempt = lastRevalidateAttempt.get(cacheKey) ?? 0;
    const isStale = now > cached.freshUntil;
    const canRevalidate = now - lastAttempt >= minInterval;

    // Always sync in background when stale (e.g. after 2-3 mins) or if onUpdate listener is provided and cooldown passed
    if (isStale || (options?.onUpdate && canRevalidate)) {
      void revalidateKey(key, fetcher, options).catch(() => {
        // Keep serving cached data if background sync fails
      });
    }
    return cached.data;
  }

  return revalidateKey(key, fetcher, options);
}

/**
 * Subscribes to background sync updates for a specific cache key or prefix.
 * Returns an unsubscribe cleanup function.
 */
export function subscribeCacheSync<T = any>(
  keyOrPrefix: string,
  callback: (data: T, matchedKey: string) => void
): () => void {
  if (!isBrowser()) return () => {};

  const handler = (e: Event) => {
    const detail = (e as CustomEvent<{ key: string; data: T }>).detail;
    if (!detail) return;
    if (detail.key === keyOrPrefix || detail.key.startsWith(keyOrPrefix)) {
      callback(detail.data, detail.key);
    }
  };

  window.addEventListener(CACHE_SYNC_EVENT, handler);
  return () => window.removeEventListener(CACHE_SYNC_EVENT, handler);
}
