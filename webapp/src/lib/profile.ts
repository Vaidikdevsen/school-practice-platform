import { apiCall, getAccessToken } from "./apiAuth";
import { getCached, setCached, swrFetch } from "./clientCache";

/*
 * Profile operations are routed through the backend server (`/api/profile`),
 * which caches profiles in server memory and uses a write-behind queue to update
 * `public.profiles` asynchronously without overloading the database.
 */
export async function saveClassLevel(value: 10 | 12) {
  try {
    const token = await getAccessToken();
    if (!token) return;
    await apiCall("/api/profile", token, {
      method: "PATCH",
      body: { classLevel: value },
    });
  } catch {
    /* choice is already remembered locally; syncs on next change */
  }
}

/**
 * Reads the student's `section` via the cached backend `/api/profile` endpoint.
 */
export async function loadStudentSection(userId: string): Promise<string | null> {
  if (!userId || userId === "admin" || userId === "admin-key") return null;
  const cacheKey = `profile:section:${userId}`;
  const cached = getCached<string | null>(cacheKey);
  if (cached !== null) return cached;

  try {
    return await swrFetch<string | null>(
      cacheKey,
      async () => {
        const token = await getAccessToken();
        if (!token) return null;
        const res = await apiCall<{
          profile?: { section?: string | null; role?: string };
        }>("/api/profile", token);
        if (!res?.profile || res.profile.role === "teacher") return null;
        const sec = res.profile.section?.trim() || null;
        setCached(cacheKey, sec);
        return sec;
      },
      { ttlMs: 300 * 1000, staleTtlMs: 30 * 60 * 1000 }
    );
  } catch {
    return null;
  }
}
