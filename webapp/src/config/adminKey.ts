import "./rootEnv.ts";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/*
 * Admin key. A long secret that only the owner knows (ADMIN_ACCESS_KEY in the server environment, never in the browser).
 * Typing it on the sign-in screen gives an admin session without any email being marked as admin.
 *
 * Why it must be long: a short code such as 009 has only 1000 possibilities and could be guessed in seconds. The key must be at
 * least 16 characters, it is compared in constant time, wrong tries are limited per address, and the session is a signed cookie that
 * expires after 8 hours. If ADMIN_ACCESS_KEY is missing or too short, the admin key is switched off.
 */
export const ADMIN_COOKIE = "bp_admin";
export const ADMIN_KEY_MIN = 16;
export const ADMIN_KEY_USER = "admin-key";
const SESSION_MS = 8 * 60 * 60 * 1000;
const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;
/** Upper bound on tracked addresses so a spoofed X-Forwarded-For flood cannot exhaust memory. */
const MAX_TRACKED_IPS = 5000;
/** Global cap. Per-address limits alone are bypassable by rotating a spoofed X-Forwarded-For. */
const MAX_GLOBAL_FAILS = 100;
/**
 * The global cap protects against distributed guessing, but a hard 15-minute global lock is
 * itself a denial-of-service: 100 junk attempts would stop the owner from signing in.
 * Keep the per-address lock at 15 minutes and make the global cooldown short.
 */
const GLOBAL_LOCK_MS = 60 * 1000;

/** Random per-process fallback secret for signing/verifying local demo admin cookies when ADMIN_ACCESS_KEY is not set. */
const PROCESS_FALLBACK_SECRET = randomBytes(32).toString("hex");

const digest = (s: string) => createHash("sha256").update(s).digest();
const configuredKey = () => (process.env.ADMIN_ACCESS_KEY ?? "").trim();
const isDevShortcutAllowed = () =>
  process.env.NODE_ENV !== "production" || process.env.BOARDPREP_DEMO_LOGIN === "1";

export const adminKeyConfigured = () => configuredKey().length >= ADMIN_KEY_MIN;

export function checkAdminKey(input: unknown): boolean {
  if (!adminKeyConfigured() || typeof input !== "string") return false;
  return timingSafeEqual(digest(input.trim()), digest(configuredKey()));
}

const secret = () => {
  const sessionSecret = (process.env.ADMIN_SESSION_SECRET ?? "").trim();
  if (sessionSecret.length >= ADMIN_KEY_MIN) return sessionSecret;
  if (adminKeyConfigured()) return configuredKey();
  return PROCESS_FALLBACK_SECRET;
};

const mac = (exp: number) => createHmac("sha256", secret()).update(`admin.${exp}`).digest("hex");

export function signAdminToken(now = Date.now()): { token: string; maxAgeSeconds: number } {
  const exp = now + SESSION_MS;
  return { token: `${exp}.${mac(exp)}`, maxAgeSeconds: Math.floor(SESSION_MS / 1000) };
}

export function verifyAdminToken(token: string | undefined | null, now = Date.now()): boolean {
  if ((!adminKeyConfigured() && !isDevShortcutAllowed()) || !token) return false;
  const [expText, given] = token.split(".");
  const exp = Number(expText);
  if (!Number.isFinite(exp) || exp < now || !given) return false;
  const want = Buffer.from(mac(exp), "hex");
  const have = Buffer.from(given, "hex");
  return want.length === have.length && timingSafeEqual(want, have);
}

export function adminCookieValue(cookieHeader: string | undefined | null): string | null {
  const match = new RegExp(`(?:^|;\\s*)${ADMIN_COOKIE}=([^;]+)`).exec(cookieHeader ?? "");
  if (!match) return null;
  try {
    // A malformed percent-escape must not throw a 500 out of an auth check.
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

export const hasAdminSession = (cookieHeader: string | undefined | null) => verifyAdminToken(adminCookieValue(cookieHeader));

// wrong tries per address, kept in memory (one server). Five wrong tries lock that address for 15 minutes.
const fails = new Map<string, { n: number; until: number }>();

function pruneFailures(now: number) {
  for (const [key, entry] of fails) {
    if (entry.until <= now) fails.delete(key);
  }
  // Evict unlocked entries (n < MAX_FAILS) first before evicting any locked entry.
  if (fails.size >= MAX_TRACKED_IPS) {
    for (const [key, entry] of fails) {
      if (fails.size < MAX_TRACKED_IPS) break;
      if (key !== "__global__" && entry.n < MAX_FAILS) {
        fails.delete(key);
      }
    }
  }
  while (fails.size >= MAX_TRACKED_IPS) {
    let evicted = false;
    for (const key of fails.keys()) {
      if (key !== "__global__") {
        fails.delete(key);
        evicted = true;
        break;
      }
    }
    if (!evicted) break;
  }
}

export function adminAttemptAllowed(ip: string, now = Date.now()): boolean {
  pruneFailures(now);
  const f = fails.get(ip);
  const hasFailure = Boolean(f && f.until > now && f.n >= 1);
  const global = fails.get("__global__");
  if (
    global &&
    global.until > now &&
    global.n >= MAX_GLOBAL_FAILS &&
    (hasFailure || ip === "unknown")
  ) {
    return false;
  }
  return !f || f.until <= now || f.n < MAX_FAILS;
}

export function recordAdminFailure(ip: string, now = Date.now()) {
  pruneFailures(now);
  const f = fails.get(ip);
  const fresh = !f || f.until <= now;
  const n = fresh ? 1 : f.n + 1;
  fails.set(ip, { n, until: now + LOCK_MS });

  const global = fails.get("__global__");
  const globalFresh = !global || global.until <= now;
  fails.set("__global__", {
    n: globalFresh ? 1 : global.n + 1,
    until: now + GLOBAL_LOCK_MS,
  });
}

export const clearAdminFailures = (ip: string, now = Date.now()) => {
  fails.delete(ip);
  const global = fails.get("__global__");
  if (global && global.until <= now) fails.delete("__global__");
};
