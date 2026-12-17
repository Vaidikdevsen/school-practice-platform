import { authIsLive, getSession } from "./auth";
import { getCached, invalidateClientCache, swrFetch } from "./clientCache";
import { supabase } from "./supabase";

let cachedToken: { token: string | null; expiresAt: number; userId: string | null } | null = null;
let inFlightTokenPromise: Promise<string | null> | null = null;
let authListenerAttached = false;
const TOKEN_CACHE_TTL_MS = 60 * 1000; // 60 seconds in-memory token cache

function ensureAuthListener() {
  if (authListenerAttached || typeof window === "undefined" || !authIsLive) return;
  authListenerAttached = true;
  try {
    supabase().auth.onAuthStateChange((_event, session) => {
      if (session?.access_token) {
        cachedToken = {
          token: session.access_token,
          expiresAt: Date.now() + TOKEN_CACHE_TTL_MS,
          userId: session.user?.id ?? getSession()?.userId ?? null,
        };
      } else {
        cachedToken = null;
      }
    });
  } catch {
    // ignore listener errors when offline
  }
}

export function clearCachedAccessToken() {
  cachedToken = null;
  inFlightTokenPromise = null;
}

export async function getAccessToken(): Promise<string | null> {
  const session = getSession();
  if (session?.userId === "admin" || session?.userId === "admin-key") {
    return "admin";
  }

  ensureAuthListener();

  const now = Date.now();
  const activeUserId = session?.userId ?? null;
  if (cachedToken && now < cachedToken.expiresAt && cachedToken.userId === activeUserId) {
    return cachedToken.token;
  }

  if (inFlightTokenPromise) {
    return inFlightTokenPromise;
  }

  inFlightTokenPromise = (async () => {
    try {
      // If connected to live Supabase, try getting the real JWT first
      if (authIsLive) {
        try {
          const result = await Promise.race([
            supabase().auth.getSession(),
            new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500)),
          ]);
          const liveToken = result?.data.session?.access_token ?? null;
          if (liveToken) {
            cachedToken = {
              token: liveToken,
              expiresAt: Date.now() + TOKEN_CACHE_TTL_MS,
              userId: result?.data.session?.user?.id ?? activeUserId,
            };
            return liveToken;
          }
        } catch {
          // Fall through to role fallback
        }
      }

      const fallbackToken =
        session?.admin || session?.role === "admin"
          ? "admin"
          : session?.role === "teacher"
          ? "teacher"
          : session?.role === "student"
          ? "student"
          : null;

      cachedToken = {
        token: fallbackToken,
        expiresAt: Date.now() + TOKEN_CACHE_TTL_MS,
        userId: activeUserId,
      };
      return fallbackToken;
    } finally {
      inFlightTokenPromise = null;
    }
  })();

  return inFlightTokenPromise;
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export type ApiCallOptions<T = unknown> = {
  method?: string;
  body?: unknown;
  /** Optional callback invoked when background Stale-While-Revalidate sync completes with fresh server data */
  onUpdate?: (fresh: T) => void;
  /** Force network fetch instead of serving from client cache */
  forceNetwork?: boolean;
  /** Custom client cache TTL in ms (default: 150_000 = 2.5 minutes) */
  ttlMs?: number;
  /** How long to wait for the server before giving up, in ms (default 8000). AI answers need longer. */
  timeoutMs?: number;
};

async function rawNetworkFetch<T>(
  path: string,
  effectiveToken: string | null,
  method: string,
  body?: unknown,
  forceNetwork?: boolean,
  timeoutMs = 8000
): Promise<T | null> {
  let res: Response;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    res = await fetch(path, {
      method,
      credentials: "same-origin",
      cache: method === "GET" && !forceNetwork ? "default" : "no-store",
      headers: {
        "x-boardprep-scope": getSession()?.userId ?? "anon",
        ...(effectiveToken ? { Authorization: `Bearer ${effectiveToken}` } : {}),
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    clearTimeout(timer);
  } catch {
    return null;
  }

  const json = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new ApiError(res.status, json.error ?? "Request failed. Please try again.");
  }
  return json as T;
}

/**
 * Calls a backend API route with automatic Stale-While-Revalidate (SWR) caching for GET requests
 * and automatic cache invalidation for write mutations (POST, PUT, PATCH, DELETE).
 */
export async function apiCall<T>(
  path: string,
  token?: string | null,
  init: ApiCallOptions<T> = {}
): Promise<T | null> {
  const method = (init.method ?? "GET").toUpperCase();
  const effectiveToken = token !== undefined ? token : await getAccessToken();
  const cacheKey = `api:${path}`;

  if (method === "GET") {
    try {
      return await swrFetch<T | null>(
        cacheKey,
        async () => {
          const fresh = await rawNetworkFetch<T>(path, effectiveToken, "GET", undefined, init.forceNetwork);
          if (fresh === null) {
            const fallback = getCached<T>(cacheKey);
            if (fallback !== null) return fallback;
          }
          return fresh;
        },
        {
          ttlMs: init.ttlMs ?? 150 * 1000,
          onUpdate: init.onUpdate
            ? (fresh) => {
                if (fresh !== null) init.onUpdate!(fresh);
              }
            : undefined,
          forceNetwork: init.forceNetwork,
        }
      );
    } catch (err) {
      const fallback = getCached<T>(cacheKey);
      if (fallback !== null) return fallback;
      throw err;
    }
  }

  // For mutations (POST, PUT, PATCH, DELETE), execute immediately and invalidate related caches
  const result = await rawNetworkFetch<T>(path, effectiveToken, method, init.body, true, init.timeoutMs);
  const baseResource = path.split("?")[0];
  invalidateClientCache(`api:${baseResource}`);
  return result;
}