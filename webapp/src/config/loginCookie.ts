import "./rootEnv.ts";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/*
 * "Keep me signed in" for 3 days. After a good sign-in the server sets this signed, HttpOnly cookie (JavaScript on the
 * page cannot read it). The app checks it each time it opens: while the cookie is valid the device stays signed in, and
 * once it expires (3 days after sign-in) the person has to sign in again. It holds only the user id and an expiry, never a password or token.
 *
 * It is signed with ADMIN_SESSION_SECRET, or else a key derived from the server's own database key, so nobody can forge one.
 */
export const LOGIN_COOKIE = "bp_login";
export const LOGIN_MAX_AGE_SECONDS = 3 * 24 * 60 * 60;

const FALLBACK = randomBytes(32).toString("hex");

const secret = () => {
  const explicit = (process.env.ADMIN_SESSION_SECRET ?? "").trim();
  if (explicit.length >= 16) return `login:${explicit}`;
  const service = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
  if (service.length >= 16) return `login:${service}`;
  return `login:${FALLBACK}`;
};

const mac = (uid: string, exp: number) => createHmac("sha256", secret()).update(`login.${uid}.${exp}`).digest("hex");

export function signLoginToken(uid: string, now = Date.now()): string {
  const exp = now + LOGIN_MAX_AGE_SECONDS * 1000;
  return `${uid}.${exp}.${mac(uid, exp)}`;
}

/** Returns the user id if the cookie is genuine and not expired, otherwise null. */
export function verifyLoginToken(token: string | null | undefined, now = Date.now()): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [uid, expText, given] = parts;
  const exp = Number(expText);
  if (!uid || !Number.isFinite(exp) || exp < now || !/^[0-9a-f]+$/i.test(given)) return null;
  const want = Buffer.from(mac(uid, exp), "hex");
  const have = Buffer.from(given, "hex");
  return want.length === have.length && timingSafeEqual(want, have) ? uid : null;
}

export function loginCookieValue(cookieHeader: string | null | undefined): string | null {
  const match = new RegExp(`(?:^|;\\s*)${LOGIN_COOKIE}=([^;]+)`).exec(cookieHeader ?? "");
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}
