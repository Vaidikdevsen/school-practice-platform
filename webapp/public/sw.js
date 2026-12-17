// Bypass caching and clear caches in development
if (self.location.hostname === "localhost" || self.location.hostname === "127.0.0.1") {
  self.addEventListener("install", () => self.skipWaiting());
  self.addEventListener("activate", (event) => {
    event.waitUntil(
      caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
        .then(() => self.clients.claim())
    );
  });
}

/*
 * BoardPrep Service Worker (v5):
 * - Uses Cache-First for `/_next/static/*`, `/_next/image*`, and `/public/*.webp` (and `/*.webp`) assets.
 * - Never intercepts or blocks `/api/*` requests on slow network timeouts; `clientCache.ts` handles API SWR & deduplication cleanly.
 * - Uses Stale-While-Revalidate for public page navigations with offline fallback.
 */
const STATIC_CACHE = "boardprep-static-v6";
const PAGE_CACHE = "boardprep-pages-v6";
const OFFLINE = "/offline";

// Freshness window: 3 minutes; max stale window: 30 minutes
const SWR_FRESH_MS = 3 * 60 * 1000;
const SWR_MAX_STALE_MS = 30 * 60 * 1000;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      try {
        const res = await fetch(OFFLINE, { cache: "reload" });
        if (res.ok) {
          await cache.put(OFFLINE, res.clone());
          const html = await res.text();
          const files = new Set(html.match(/\/_next\/static\/[^"'\\)\s]+/g) || []);
          files.add("/mascot-study.webp");
          files.add("/mascot-idea.webp");
          files.add("/mascot-idea-head.webp");
          files.add("/avatar-default.webp");
          files.add("/login-bg.webp");
          // the logo and the intro clip, so the offline screen can play it with no connection
          files.add("/logo-owl.webp");
          files.add("/logo-owl-anim.webp");
          files.add("/wordmark.webp");
          files.add("/wordmark-dark.webp");
          files.add("/media/intro-poster.jpg");
          files.add("/media/intro.mp4");
          await Promise.all([...files].map((f) => cache.add(f).catch(() => undefined)));
        }
      } catch {
        // ignore install prefetch failure
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([STATIC_CACHE, PAGE_CACHE]);
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith("boardprep-") && !keep.has(k))
          .map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});

async function notifyClientsOfSync(url, kind) {
  try {
    const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: false });
    for (const client of clients) {
      client.postMessage({
        type: "BOARDPREP_SWR_SYNCED",
        url,
        kind,
        timestamp: Date.now(),
      });
    }
  } catch {
    // ignore postMessage errors
  }
}

async function putWithTimestamp(cacheName, request, response) {
  if (!response || !response.ok || response.status !== 200) return;
  try {
    const cache = await caches.open(cacheName);
    const headers = new Headers(response.headers);
    headers.set("x-sw-cached-at", String(Date.now()));
    const body = await response.clone().arrayBuffer();
    const stamped = new Response(body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
    await cache.put(request, stamped);
  } catch {
    // ignore cache write errors
  }
}

function getCacheAgeMs(cachedResponse) {
  if (!cachedResponse) return Infinity;
  const raw = cachedResponse.headers.get("x-sw-cached-at");
  const ts = raw ? Number(raw) : 0;
  return ts > 0 ? Date.now() - ts : 0;
}

function isPrivatePage(pathname) {
  return pathname === "/" || /^\/(student|teacher|admin|login)(\/|$)/.test(pathname);
}

// Video: kept whole in the cache, and answered with the byte range the browser asks for (Safari needs this to play it).
async function serveVideo(req, pathname) {
  const cache = await caches.open(STATIC_CACHE);
  let full = await cache.match(pathname);
  if (!full) {
    const res = await fetch(pathname);
    if (!res.ok || res.status !== 200) return res;
    await cache.put(pathname, res.clone());
    full = res;
  }
  const range = req.headers.get("range");
  const match = range && /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match) return full;
  const blob = await full.blob();
  const size = blob.size;
  let start = match[1] ? Number(match[1]) : size - Number(match[2] || 0);
  let end = match[1] && match[2] ? Number(match[2]) : size - 1;
  start = Math.max(0, start);
  end = Math.min(size - 1, end);
  if (!(start <= end)) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": "video/mp4",
      "Content-Length": String(end - start + 1),
      "Content-Range": "bytes " + start + "-" + end + "/" + size,
      "Accept-Ranges": "bytes",
    },
  });
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never block `/api/*` requests in the Service Worker; let `clientCache.ts` handle API caching & deduplication cleanly.
  if (url.pathname.startsWith("/api/")) {
    return;
  }

  if (url.pathname.startsWith("/media/") && url.pathname.endsWith(".mp4")) {
    event.respondWith(serveVideo(req, url.pathname).catch(() => Response.error()));
    return;
  }

  // 1. Immutable static assets & .webp images: Cache-First
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/_next/image") ||
    url.pathname.startsWith("/public/") ||
    /\.(webp|png|jpg|jpeg|svg|woff2)$/.test(url.pathname)
  ) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) void cache.put(req, res.clone());
        return res;
      }),
    );
    return;
  }

  // Never cache authenticated HTML/RSC data, but show the offline page on failed full navigations.
  if (isPrivatePage(url.pathname)) {
    if (req.mode === "navigate") {
      event.respondWith(
        (async () => {
          try {
            return await fetch(req);
          } catch {
            return (await caches.match(OFFLINE)) || Response.error();
          }
        })(),
      );
    }
    return;
  }

  // 2. Public page navigations & Next.js RSC transitions: Stale-While-Revalidate
  const isRsc = url.searchParams.has("_rsc") || req.headers.get("RSC") === "1";
  if (req.mode === "navigate" || isRsc) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(PAGE_CACHE);
        const cached = await cache.match(req);
        const ageMs = getCacheAgeMs(cached);

        const networkPromise = fetch(req)
          .then(async (res) => {
            if (res && res.ok) {
              await putWithTimestamp(PAGE_CACHE, req, res.clone());
              if (cached && ageMs >= SWR_FRESH_MS) {
                void notifyClientsOfSync(req.url, "page");
              }
            }
            return res;
          })
          .catch(() => null);

        if (cached && ageMs <= SWR_MAX_STALE_MS) {
          event.waitUntil(networkPromise);
          return cached;
        }

        const fresh = await networkPromise;
        if (fresh) return fresh;
        if (cached) return cached;
        if (req.mode === "navigate") {
          const offlineFallback = await caches.match(OFFLINE);
          if (offlineFallback) return offlineFallback;
        }
        return Response.error();
      })(),
    );
  }
});
