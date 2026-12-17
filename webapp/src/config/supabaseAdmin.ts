import "./rootEnv";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { hashCacheToken, serverCache } from "../lib/serverCache";

let admin: SupabaseClient | null = null;

function resolveSupabaseUrl(): string | undefined {
  return process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
}

/** Supabase client using the service role key. Bypasses RLS, never send this key to the browser. */
export function getSupabaseAdmin(): SupabaseClient {
  if (admin) return admin;
  const url = resolveSupabaseUrl();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new HttpError(
      500,
      "Backend database is not configured. Missing SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) or SUPABASE_SERVICE_ROLE_KEY."
    );
  }
  admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return admin;
}

/** An error that carries the HTTP status the handler should answer with. */
export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "HttpError";
  }
}

export const backendSupabaseConfigured: boolean = Boolean(
  resolveSupabaseUrl() && process.env.SUPABASE_SERVICE_ROLE_KEY
);

export type VerifiedUser = {
  userId: string;
  classLevel?: number;
  role: "student" | "teacher" | "admin";
  subject?: string;
};

/** Pulls the token out of an `Authorization: Bearer <token>` header. */
export function bearerToken(header: string | null | undefined): string | null {
  const match = /^Bearer\s+(\S+)$/i.exec(header ?? "");
  return match ? match[1] : null;
}

/**
 * The 009 / demo sign-in is a local convenience and must never be enabled by a value
 * that is baked into a production build (`NEXT_PUBLIC_*`), and never merely because the
 * backend is unconfigured (that used to fail open and hand out admin to anonymous callers).
 *
 * `start.sh` / `start.bat` set `BOARDPREP_DEMO_LOGIN=1` at run time for local use. A build
 * started without it rejects `009` and `Bearer admin`, so a deployed artifact is inert.
 */
export function isDevShortcutAllowed(): boolean {
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.BOARDPREP_DEMO_LOGIN === "1"
  );
}

/**
 * Verifies a JWT from a student, teacher, or admin, and looks up their profile row.
 * Uses a short server-side cache (30 s, no stale serving) so a role change or suspension
 * takes effect quickly.
 */
export async function verifyStudentToken(jwt: string | null): Promise<VerifiedUser> {
  if (!jwt) throw new HttpError(401, "Sign in to use this feature.");

  if (isDevShortcutAllowed()) {
    // Dev & local admin shortcut bypass
    if (jwt === "admin" || jwt === "009" || jwt === "dev-admin-009" || jwt === "admin-key") {
      return {
        userId: "admin",
        role: "admin",
      };
    }

    // Dev & local teacher bypass
    if (jwt === "teacher") {
      return {
        userId: "teacher",
        role: "teacher",
      };
    }

    // Dev & local student bypass
    if (jwt === "student") {
      return {
        userId: "student",
        role: "student",
      };
    }
  }

  const cacheKey = `auth:token:${hashCacheToken(jwt)}`;
  return serverCache.getOrFetch<VerifiedUser>(
    cacheKey,
    async () => {
      const client = getSupabaseAdmin();
      const { data: authUser, error: authError } = await client.auth.getUser(jwt);
      if (authError || !authUser.user) {
        throw new HttpError(401, "Your sign-in has expired. Please sign in again.");
      }
      let { data: profile, error: profileError } = await client
        .from("profiles")
        .select("role, class_level, subject, is_suspended")
        .eq("id", authUser.user.id)
        .maybeSingle();

      if (profileError) {
        const fallback = await client
          .from("profiles")
          .select("role, class_level, is_suspended")
          .eq("id", authUser.user.id)
          .maybeSingle();
        if (fallback.error) throw fallback.error;
        profile = fallback.data ? { ...fallback.data, subject: null } : null;
      }

      // Suspending a user in the admin screen must actually stop their API access,
      // not just hide the row from the UI. Cached for 30 s only (see ttlMs below).
      if (profile?.is_suspended === true) {
        throw new HttpError(403, "This account is suspended. Contact your school.");
      }

      const rawRole = profile?.role;
      const role: "student" | "teacher" | "admin" =
        rawRole === "teacher" || rawRole === "admin" ? rawRole : "student";

      return {
        userId: authUser.user.id,
        classLevel: profile?.class_level ?? undefined,
        role,
        subject: profile?.subject ? String(profile.subject) : undefined,
      };
    },
    {
      ttlMs: 30 * 1000,
      staleWhileRevalidateMs: 0,
      tags: ["auth", "users"],
    }
  );
}

export const supabaseIsConfigured = backendSupabaseConfigured;
