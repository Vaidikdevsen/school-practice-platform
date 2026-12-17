import {
  backendSupabaseConfigured,
  getSupabaseAdmin,
  HttpError,
} from "../config/supabaseAdmin";
import { serverCache } from "../lib/serverCache";
import { isUuid } from "../services/doubtService";
import {
  asObject,
  authenticate,
  fail,
  ok,
  okPrivateRead,
  toResponse,
  type BackendRequest,
  type BackendResponse,
} from "./http";

export type UserProfileData = {
  userId: string;
  role: "student" | "teacher" | "admin";
  classLevel: 10 | 12 | null;
  section: string | null;
  subject: string | null;
};

/**
 * Server-side profile cache & write-behind handler (`/api/profile`).
 * Takes profile reads and `class_level` updates off the client's direct Supabase connection:
 * - GET returns the user's profile from the server cache (3 min fresh + 10 min SWR).
 * - PATCH updates the user's `class_level` immediately in the server cache and asynchronously
 *   syncs it to `public.profiles` via the server's write-behind queue.
 */
export async function handleProfile(req: BackendRequest): Promise<BackendResponse> {
  try {
    const user = await authenticate(req);
    const cacheKey = `profile:user:${user.userId}`;

    if (req.method === "GET") {
      const profile = await serverCache.getOrFetch<UserProfileData>(
        cacheKey,
        async () => {
          if (!backendSupabaseConfigured || !isUuid(user.userId)) {
            const isAdmin = user.role === "admin";
            return {
              userId: user.userId,
              role: user.role,
              classLevel: isAdmin ? null : (user.classLevel === 12 ? 12 : 10) as 10 | 12,
              section: user.role === "teacher" || isAdmin ? null : "A",
              subject: user.role === "teacher" ? user.subject ?? "Mathematics" : null,
            };
          }
          const db = getSupabaseAdmin();
          const { data } = await db
            .from("profiles")
            .select("role, class_level, section, subject")
            .eq("id", user.userId)
            .maybeSingle();

          const role =
            data?.role === "teacher" || data?.role === "admin"
              ? data.role
              : user.role;
          const classLevel: 10 | 12 | null =
            role === "admin"
              ? null
              : Number(data?.class_level ?? user.classLevel) === 12
              ? 12
              : 10;
          const section =
            role === "teacher" || role === "admin"
              ? null
              : data?.section?.trim() || "A";
          const subject =
            role === "teacher"
              ? data?.subject?.trim() || user.subject || "Mathematics"
              : null;

          return {
            userId: user.userId,
            role,
            classLevel,
            section,
            subject,
          };
        },
        {
          ttlMs: 3 * 60 * 1000,
          staleWhileRevalidateMs: 10 * 60 * 1000,
          tags: ["users:merged", `profile:${user.userId}`],
        }
      );

      return okPrivateRead({ profile });
    }

    if (req.method === "PATCH" || req.method === "POST") {
      if (user.role === "admin") {
        throw new HttpError(403, "Admin profile class fields are not editable.");
      }
      const body = asObject(req.body);
      const rawClass = body.classLevel ?? body.class_level;
      const classLevel: 10 | 12 = Number(rawClass) === 12 ? 12 : 10;
      if (Number(rawClass) !== 10 && Number(rawClass) !== 12) {
        throw new HttpError(400, "Class level must be 10 or 12.");
      }

      const existing = serverCache.getEntry<UserProfileData>(cacheKey)?.value;
      const updated: UserProfileData = {
        userId: user.userId,
        role: existing?.role ?? user.role,
        classLevel,
        section: existing?.section ?? (user.role === "teacher" ? null : "A"),
        subject: existing?.subject ?? user.subject ?? null,
      };

      // Update server memory immediately so subsequent reads are instant.
      // Only invalidate this user's profile tag and the merged user list so other users'
      // verified auth tokens are not evicted across the server.
      serverCache.invalidateByTags(`profile:${user.userId}`);
      serverCache.invalidateKey("users:merged:all");
      serverCache.set(cacheKey, updated, {
        ttlMs: 3 * 60 * 1000,
        staleWhileRevalidateMs: 10 * 60 * 1000,
        tags: ["users:merged", `profile:${user.userId}`],
      });

      // Asynchronously persist to Supabase on the server via write-behind queue
      if (backendSupabaseConfigured && isUuid(user.userId)) {
        serverCache.enqueueWriteBehind(`profile:class:${user.userId}`, async () => {
          const db = getSupabaseAdmin();
          await db
            .from("profiles")
            .update({ class_level: classLevel })
            .eq("id", user.userId);
        });
      }

      return ok({ ok: true, profile: updated });
    }

    return fail(405, "Method not allowed.");
  } catch (err) {
    return toResponse(err);
  }
}
