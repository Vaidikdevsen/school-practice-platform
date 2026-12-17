import "../config/rootEnv";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

/**
 * Two-Tier Server Cache (RAM + Persistent Disk Snapshot), Singleflight Request Deduplication,
 * Stale-While-Revalidate (SWR) Background Sync, Per-User Page Snapshot Cache, and Write-Behind Queue.
 *
 * Designed so the Backend Server takes the computational, filtering, and I/O load off the database:
 * 1. RAM + Disk Persistence (`.data/server-cache-snapshot.json`): Survives server restarts without
 *    causing a cold-start database stampede.
 * 2. Fresh Window (default 3 mins = 180_000 ms) + Stale-While-Revalidate Window (default +10 mins):
 *    When a user revisits a page after 2-3 minutes, the server immediately returns the cached snapshot
 *    from server RAM and spawns a background sync task on the server to pull the latest database state.
 * 3. Singleflight Deduplication: 100 concurrent requests for the same resource trigger only 1 DB query.
 * 4. Write-Behind Queue (`enqueueWriteBehind`): Absorbs frequent user state updates in server memory
 *    immediately and flushes them to the database asynchronously in the background.
 */

export type CacheOptions = {
  /** Fresh TTL in milliseconds (default: 180_000 = 3 minutes) */
  ttlMs?: number;
  /** Additional stale-while-revalidate window in ms (default: 600_000 = 10 minutes) */
  staleWhileRevalidateMs?: number;
  /** Logical tags for group invalidation (e.g., ["mocks", "curriculum"]) */
  tags?: string[];
  /** Force bypass cache and refresh from database */
  forceRefresh?: boolean;
  /** Persist this entry to the disk snapshot (default: true) */
  persistToDisk?: boolean;
};

type CacheEntry<T = unknown> = {
  value: T;
  createdAt: number;
  freshUntil: number;
  staleUntil: number;
  etag: string;
  tags: Set<string>;
  persistToDisk: boolean;
};

type SerializedCacheEntry = {
  value: unknown;
  createdAt: number;
  freshUntil: number;
  staleUntil: number;
  etag: string;
  tags: string[];
};

const DEFAULT_TTL_MS = 3 * 60 * 1000; // 3 minutes fresh
const DEFAULT_SWR_MS = 10 * 60 * 1000; // +10 minutes stale-while-revalidate
const MAX_CACHE_ENTRIES = 3000;
const DISK_SNAPSHOT_PATH = path.join(process.cwd(), ".data", "server-cache-snapshot.json");

/**
 * Values under these prefixes contain personal data, answer keys or credentials and must
 * never be written to the plaintext disk snapshot. They stay in RAM only.
 */
const DISK_DENYLIST = [
  "auth:",
  "users:",
  "profile:",
  "profiles:",
  "attempt:",
  "attempts:",
  "progress:",
  "results:",
  "doubts:",
  "tutor:",
  "qotd:",
  // Signed storage URLs are short-lived credentials; keep them out of the disk snapshot.
  "pyqs:signed:",
  "revision:signed:",
];

const isDiskSensitiveKey = (key: string) => DISK_DENYLIST.some((prefix) => key.startsWith(prefix));

/** Set SERVER_CACHE_DISK=0 to disable the on-disk snapshot entirely. */
const diskPersistenceDisabled = () => process.env.SERVER_CACHE_DISK === "0";

class ServerCacheManager {
  private store = new Map<string, CacheEntry>();
  private inFlight = new Map<string, Promise<unknown>>();
  private writeBehindQueue = new Map<string, () => Promise<void>>();
  private writeBehindTimer: ReturnType<typeof setTimeout> | null = null;
  private diskSaveTimer: ReturnType<typeof setTimeout> | null = null;
  private diskLoaded = false;

  private hits = 0;
  private misses = 0;
  private staleRevalidations = 0;
  private writeBehindFlushed = 0;

  constructor() {
    this.loadFromDisk();
  }

  private loadFromDisk() {
    if (this.diskLoaded) return;
    this.diskLoaded = true;
    if (diskPersistenceDisabled()) return;
    try {
      if (!fs.existsSync(DISK_SNAPSHOT_PATH)) return;
      const raw = fs.readFileSync(DISK_SNAPSHOT_PATH, "utf8");
      const parsed = JSON.parse(raw) as Record<string, SerializedCacheEntry>;
      if (!parsed || typeof parsed !== "object") return;
      const now = Date.now();
      let containsLegacyPii = false;
      for (const [k, item] of Object.entries(parsed)) {
        if (isDiskSensitiveKey(k)) {
          containsLegacyPii = true;
          continue;
        }
        if (!item || typeof item.staleUntil !== "number" || now > item.staleUntil) continue;
        this.store.set(k, {
          value: item.value,
          createdAt: item.createdAt,
          freshUntil: item.freshUntil,
          staleUntil: item.staleUntil,
          etag: item.etag || this.computeEtag(item.value),
          tags: new Set(Array.isArray(item.tags) ? item.tags : []),
          persistToDisk: true,
        });
      }
      // Purge snapshots written by older versions that included PII.
      if (containsLegacyPii) {
        try {
          fs.unlinkSync(DISK_SNAPSHOT_PATH);
        } catch {
          // ignore
        }
      }
    } catch {
      // ignore disk snapshot read errors
    }
  }

  private scheduleDiskSave() {
    if (this.diskSaveTimer) return;
    this.diskSaveTimer = setTimeout(() => {
      this.diskSaveTimer = null;
      this.flushToDisk();
    }, 1500);
    if (typeof this.diskSaveTimer === "object" && "unref" in this.diskSaveTimer) {
      this.diskSaveTimer.unref();
    }
  }

  private flushToDisk() {
    if (diskPersistenceDisabled()) return;
    try {
      const now = Date.now();
      const serializable: Record<string, SerializedCacheEntry> = {};
      for (const [k, entry] of this.store.entries()) {
        if (!entry.persistToDisk || now > entry.staleUntil) continue;
        // Never write credentials or personal data to a plaintext file.
        if (isDiskSensitiveKey(k)) continue;
        serializable[k] = {
          value: entry.value,
          createdAt: entry.createdAt,
          freshUntil: entry.freshUntil,
          staleUntil: entry.staleUntil,
          etag: entry.etag,
          tags: Array.from(entry.tags),
        };
      }
      fs.mkdirSync(path.dirname(DISK_SNAPSHOT_PATH), { recursive: true, mode: 0o700 });
      fs.writeFileSync(DISK_SNAPSHOT_PATH, JSON.stringify(serializable), { encoding: "utf8", mode: 0o600 });
      // `mode` only applies when the file is created; make sure an existing file is tightened too.
      try {
        fs.chmodSync(DISK_SNAPSHOT_PATH, 0o600);
      } catch {
        // chmod is not supported on every platform
      }
    } catch {
      // ignore read-only fs errors
    }
  }

  private computeEtag(value: unknown): string {
    try {
      const raw = JSON.stringify(value) ?? "";
      return `"${createHash("sha1").update(raw).digest("hex").slice(0, 20)}"`;
    } catch {
      return `"${Date.now().toString(36)}"`;
    }
  }

  private evictIfNeeded(now = Date.now()) {
    if (this.store.size < MAX_CACHE_ENTRIES) return;
    for (const [k, entry] of this.store.entries()) {
      if (now > entry.staleUntil) {
        this.store.delete(k);
      }
    }
    if (this.store.size >= MAX_CACHE_ENTRIES) {
      const toDelete = Math.ceil(MAX_CACHE_ENTRIES * 0.2);
      let count = 0;
      for (const k of this.store.keys()) {
        this.store.delete(k);
        count += 1;
        if (count >= toDelete) break;
      }
    }
  }

  /**
   * Synchronously reads an entry if it is fresh or within its stale-while-revalidate window.
   */
  getEntry<T>(key: string, now = Date.now()): {
    value: T;
    status: "HIT" | "STALE";
    etag: string;
    ageSeconds: number;
    updatedAt: number;
  } | null {
    const entry = this.store.get(key);
    if (!entry) return null;

    if (now > entry.staleUntil) {
      this.store.delete(key);
      return null;
    }

    const isFresh = now <= entry.freshUntil;
    return {
      value: entry.value as T,
      status: isFresh ? "HIT" : "STALE",
      etag: entry.etag,
      ageSeconds: Math.max(0, Math.floor((now - entry.createdAt) / 1000)),
      updatedAt: entry.createdAt,
    };
  }

  /**
   * Stores a value in the server cache with TTL, SWR window, and tags.
   */
  set<T>(key: string, value: T, options?: CacheOptions, now = Date.now()): CacheEntry<T> {
    this.evictIfNeeded(now);
    const ttlMs = options?.ttlMs ?? DEFAULT_TTL_MS;
    const swrMs = options?.staleWhileRevalidateMs ?? DEFAULT_SWR_MS;
    const persistToDisk = options?.persistToDisk !== false && !key.startsWith("auth:token:");
    const entry: CacheEntry<T> = {
      value,
      createdAt: now,
      freshUntil: now + ttlMs,
      staleUntil: now + ttlMs + swrMs,
      etag: this.computeEtag(value),
      tags: new Set(options?.tags ?? []),
      persistToDisk,
    };
    this.store.delete(key);
    this.store.set(key, entry);
    if (persistToDisk) {
      this.scheduleDiskSave();
    }
    return entry;
  }

  /**
   * Gets a cached value or executes `fetcher()` on the server with singleflight deduplication
   * and stale-while-revalidate background refresh.
   */
  async getOrFetch<T>(
    key: string,
    fetcher: () => Promise<T>,
    options?: CacheOptions
  ): Promise<T> {
    const now = Date.now();

    if (!options?.forceRefresh) {
      const cached = this.getEntry<T>(key, now);
      if (cached) {
        this.hits += 1;
        if (cached.status === "STALE") {
          this.revalidateInBackground(key, fetcher, options);
        }
        return cached.value;
      }
    }

    this.misses += 1;
    return this.fetchWithDeduplication(key, fetcher, options);
  }

  /**
   * Returns both the value and server cache metadata (HIT/STALE/MISS, ETag, ageSeconds, updatedAt)
   * so the server can attach `X-Server-Cache` and `X-Cache-Synced-At` headers.
   */
  async getOrFetchWithMeta<T>(
    key: string,
    fetcher: () => Promise<T>,
    options?: CacheOptions
  ): Promise<{
    value: T;
    cacheStatus: "HIT" | "STALE" | "MISS";
    etag: string;
    ageSeconds: number;
    updatedAt: number;
  }> {
    const now = Date.now();

    if (!options?.forceRefresh) {
      const cached = this.getEntry<T>(key, now);
      if (cached) {
        this.hits += 1;
        if (cached.status === "STALE") {
          this.revalidateInBackground(key, fetcher, options);
        }
        return {
          value: cached.value,
          cacheStatus: cached.status,
          etag: cached.etag,
          ageSeconds: cached.ageSeconds,
          updatedAt: cached.updatedAt,
        };
      }
    }

    this.misses += 1;
    const value = await this.fetchWithDeduplication(key, fetcher, options);
    const entry = this.store.get(key);
    return {
      value,
      cacheStatus: "MISS",
      etag: entry?.etag ?? this.computeEtag(value),
      ageSeconds: 0,
      updatedAt: entry?.createdAt ?? now,
    };
  }

  private fetchWithDeduplication<T>(
    key: string,
    fetcher: () => Promise<T>,
    options?: CacheOptions
  ): Promise<T> {
    const existingPromise = this.inFlight.get(key) as Promise<T> | undefined;
    if (existingPromise) {
      return existingPromise;
    }

    const promise = (async () => {
      try {
        const freshValue = await fetcher();
        this.set(key, freshValue, options);
        return freshValue;
      } finally {
        this.inFlight.delete(key);
      }
    })();

    this.inFlight.set(key, promise);
    return promise;
  }

  private revalidateInBackground<T>(
    key: string,
    fetcher: () => Promise<T>,
    options?: CacheOptions
  ) {
    if (this.inFlight.has(key)) return;
    this.staleRevalidations += 1;
    void this.fetchWithDeduplication(key, fetcher, options).catch((err) => {
      console.warn(`[serverCache] Background revalidation failed for ${key}:`, err?.message ?? err);
    });
  }

  /**
   * Enqueues a database write to be executed asynchronously in the background by the server
   * (Write-Behind caching). If multiple updates for the same `dedupeKey` arrive within the
   * coalescing window (400ms), only the latest write hits the database!
   */
  enqueueWriteBehind(dedupeKey: string, task: () => Promise<void>) {
    this.writeBehindQueue.set(dedupeKey, task);
    if (this.writeBehindTimer) return;
    this.writeBehindTimer = setTimeout(() => {
      this.writeBehindTimer = null;
      void this.flushWriteBehind();
    }, 400);
    if (typeof this.writeBehindTimer === "object" && "unref" in this.writeBehindTimer) {
      this.writeBehindTimer.unref();
    }
  }

  async flushWriteBehind(): Promise<void> {
    const entries = Array.from(this.writeBehindQueue.entries());
    this.writeBehindQueue.clear();
    for (const [key, task] of entries) {
      try {
        await task();
        this.writeBehindFlushed += 1;
      } catch (err: any) {
        console.warn(`[serverCache] Write-behind task failed (${key}):`, err?.message ?? err);
      }
    }
  }

  invalidateKey(key: string) {
    this.store.delete(key);
    this.scheduleDiskSave();
  }

  invalidateByPrefix(...prefixes: string[]) {
    for (const key of this.store.keys()) {
      if (prefixes.some((p) => key.startsWith(p))) {
        this.store.delete(key);
      }
    }
    this.scheduleDiskSave();
  }

  invalidateByTags(...tags: string[]) {
    const tagSet = new Set(tags);
    for (const [key, entry] of this.store.entries()) {
      for (const t of entry.tags) {
        if (tagSet.has(t)) {
          this.store.delete(key);
          break;
        }
      }
    }
    this.scheduleDiskSave();
  }

  clearAll() {
    this.store.clear();
    this.inFlight.clear();
    this.writeBehindQueue.clear();
  }

  stats() {
    return {
      entries: this.store.size,
      inFlight: this.inFlight.size,
      pendingWriteBehind: this.writeBehindQueue.size,
      hits: this.hits,
      misses: this.misses,
      staleRevalidations: this.staleRevalidations,
      writeBehindFlushed: this.writeBehindFlushed,
    };
  }
}

export const serverCache = new ServerCacheManager();

/** Helper to hash sensitive tokens before using them in cache keys */
export function hashCacheToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex").slice(0, 24);
}
