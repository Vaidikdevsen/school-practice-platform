import assert from "node:assert/strict";
import test from "node:test";
import { hashCacheToken, serverCache } from "../src/lib/serverCache.ts";

test("serverCache: serves fresh value within TTL without calling fetcher again", async () => {
  serverCache.clearAll();
  let dbCalls = 0;

  const first = await serverCache.getOrFetch(
    "test:fresh",
    async () => {
      dbCalls += 1;
      return { items: ["a", "b"], count: dbCalls };
    },
    { ttlMs: 180_000, staleWhileRevalidateMs: 300_000, tags: ["items"] }
  );

  const second = await serverCache.getOrFetch(
    "test:fresh",
    async () => {
      dbCalls += 1;
      return { items: ["a", "b", "c"], count: dbCalls };
    },
    { ttlMs: 180_000, staleWhileRevalidateMs: 300_000, tags: ["items"] }
  );

  assert.equal(dbCalls, 1);
  assert.deepEqual(first, second);
});

test("serverCache: deduplicates concurrent in-flight requests (singleflight)", async () => {
  serverCache.clearAll();
  let dbCalls = 0;

  const slowFetcher = async () => {
    dbCalls += 1;
    await new Promise((r) => setTimeout(r, 30));
    return { ok: true, calls: dbCalls };
  };

  const results = await Promise.all([
    serverCache.getOrFetch("test:singleflight", slowFetcher),
    serverCache.getOrFetch("test:singleflight", slowFetcher),
    serverCache.getOrFetch("test:singleflight", slowFetcher),
  ]);

  assert.equal(dbCalls, 1);
  assert.deepEqual(results[0], { ok: true, calls: 1 });
  assert.deepEqual(results[1], { ok: true, calls: 1 });
  assert.deepEqual(results[2], { ok: true, calls: 1 });
});

test("serverCache: serves stale data immediately and revalidates in the background", async () => {
  serverCache.clearAll();
  let version = 1;

  // Seed entry with very short fresh TTL (10ms) and longer SWR window (5000ms)
  const initial = await serverCache.getOrFetch(
    "test:swr",
    async () => ({ version: version++ }),
    { ttlMs: 10, staleWhileRevalidateMs: 5000 }
  );
  assert.deepEqual(initial, { version: 1 });

  // Wait 25ms so the entry becomes STALE (past 10ms freshUntil, within 5000ms staleUntil)
  await new Promise((r) => setTimeout(r, 25));

  // Visiting within the stale window returns the cached v1 immediately and triggers background sync
  const staleHit = await serverCache.getOrFetch(
    "test:swr",
    async () => ({ version: version++ }),
    { ttlMs: 180_000, staleWhileRevalidateMs: 300_000 }
  );
  assert.deepEqual(staleHit, { version: 1 });

  // Wait briefly for background revalidation promise to resolve
  await new Promise((r) => setTimeout(r, 20));

  // Subsequent visit receives the synced v2 data
  const syncedHit = await serverCache.getOrFetch(
    "test:swr",
    async () => ({ version: 99 }),
    { ttlMs: 180_000, staleWhileRevalidateMs: 300_000 }
  );
  assert.deepEqual(syncedHit, { version: 2 });
});

test("serverCache: invalidates by tag and prefix on mutations", async () => {
  serverCache.clearAll();
  let calls = 0;

  await serverCache.getOrFetch(
    "mocks:list:10",
    async () => ++calls,
    { tags: ["mocks", "storage"] }
  );
  assert.equal(calls, 1);

  serverCache.invalidateByTags("mocks");

  const afterInvalidate = await serverCache.getOrFetch(
    "mocks:list:10",
    async () => ++calls,
    { tags: ["mocks", "storage"] }
  );
  assert.equal(afterInvalidate, 2);
  assert.equal( hashCacheToken("sample-jwt").length, 24 );
});
