import { apiCall, getAccessToken } from "./apiAuth";
import { getCached, invalidateClientCache, setCached, swrFetch } from "./clientCache";

export type DoubtStatus = "open" | "pending" | "answered" | "closed" | "resolved" | "discarded";

export type Doubt = {
  id: string;
  classLevel: 10 | 12;
  subjectId: string;
  text: string;
  createdAt: number;
  status: DoubtStatus;
  answer?: string | null;
  answeredAt?: number | null;
  answeredBy?: string | null;
  student?: { name: string | null; email: string | null };
};

export const DOUBT_MIN = 10;
export const DOUBT_MAX = 600;

type ServerList = { doubts: Doubt[] };

const studentDoubtsKey = (userId?: string) => `doubts:student:${userId || "default"}`;
const ALL_DOUBTS_KEY = "doubts:all";

/**
 * Synchronously returns cached doubts for the student so revisiting `/student/doubts`
 * after 2-3 minutes displays the page immediately while syncing in the background.
 */
export function loadCachedDoubts(userId?: string): Doubt[] | null {
  return getCached<Doubt[]>(studentDoubtsKey(userId));
}

/**
 * Synchronously returns cached doubts for teacher/admin views.
 */
export function loadCachedAllDoubts(): Doubt[] | null {
  return getCached<Doubt[]>(ALL_DOUBTS_KEY);
}

/**
 * Fetches student doubts with Stale-While-Revalidate caching:
 * returns cached doubts immediately (if available) and syncs with `/api/doubts` in the background.
 */
export async function loadDoubts(
  userId?: string,
  options?: { onUpdate?: (doubts: Doubt[]) => void; forceNetwork?: boolean }
): Promise<Doubt[]> {
  const key = studentDoubtsKey(userId);
  try {
    return await swrFetch<Doubt[]>(
      key,
      async () => {
        const token = await getAccessToken();
        const res = await apiCall<ServerList>("/api/doubts", token, { forceNetwork: true });
        return res && Array.isArray(res.doubts) ? res.doubts : getCached<Doubt[]>(key) ?? [];
      },
      {
        ttlMs: 120 * 1000,
        staleTtlMs: 30 * 60 * 1000,
        onUpdate: options?.onUpdate,
        forceNetwork: options?.forceNetwork,
      }
    );
  } catch {
    return getCached<Doubt[]>(key) ?? [];
  }
}

/** Creates a doubt in the database via the API and updates the client cache immediately */
export async function addDoubt(
  userId: string,
  input: { classLevel: 10 | 12; subjectId: string; text: string }
): Promise<Doubt[]> {
  const token = await getAccessToken();
  const res = await apiCall<ServerList>("/api/doubts", token, { method: "POST", body: input });
  if (!res || !Array.isArray(res.doubts)) {
    throw new Error("Could not save doubt to database.");
  }
  setCached(studentDoubtsKey(userId), res.doubts);
  invalidateClientCache(ALL_DOUBTS_KEY, "admin:doubts");
  return res.doubts;
}

/** Removes a doubt from the database and updates the client cache immediately */
export async function removeDoubt(userId: string, id: string): Promise<Doubt[]> {
  const token = await getAccessToken();
  const res = await apiCall<ServerList>("/api/doubts", token, { method: "DELETE", body: { id } });
  const updated = res && Array.isArray(res.doubts) ? res.doubts : [];
  setCached(studentDoubtsKey(userId), updated);
  invalidateClientCache(ALL_DOUBTS_KEY, "admin:doubts");
  return updated;
}

/**
 * Loads all student doubts for teacher/admin views with Stale-While-Revalidate caching:
 * returns cached list immediately when revisited within 2-3 minutes and syncs in the background.
 */
export async function loadAllDoubts(options?: {
  onUpdate?: (doubts: Doubt[]) => void;
  forceNetwork?: boolean;
}): Promise<Doubt[]> {
  try {
    return await swrFetch<Doubt[]>(
      ALL_DOUBTS_KEY,
      async () => {
        const token = await getAccessToken();
        try {
          const res = await apiCall<ServerList>("/api/admin/doubts", token, { forceNetwork: true });
          if (res && Array.isArray(res.doubts)) {
            return res.doubts;
          }
        } catch (err) {
          console.error("loadAllDoubts /api/admin/doubts error:", err);
        }
        try {
          const fallback = await apiCall<ServerList>("/api/doubts?all=true", token, { forceNetwork: true });
          if (fallback && Array.isArray(fallback.doubts)) {
            return fallback.doubts;
          }
        } catch (err) {
          console.error("loadAllDoubts /api/doubts?all=true error:", err);
        }
        return getCached<Doubt[]>(ALL_DOUBTS_KEY) ?? [];
      },
      {
        ttlMs: 120 * 1000,
        staleTtlMs: 30 * 60 * 1000,
        onUpdate: options?.onUpdate,
        forceNetwork: options?.forceNetwork,
      }
    );
  } catch {
    return getCached<Doubt[]>(ALL_DOUBTS_KEY) ?? [];
  }
}

/** Answer & Resolve a doubt as teacher or admin directly in the database */
export async function resolveDoubtAction(id: string, answer: string): Promise<{ ok: boolean; doubt?: Doubt; error?: string }> {
  const token = await getAccessToken();
  try {
    const res = await apiCall<{ doubt: Doubt }>("/api/admin/doubts", token, {
      method: "PATCH",
      body: { id, answer, action: "resolve", status: "resolved" },
    });
    invalidateClientCache("doubts:", "admin:doubts");
    return { ok: true, doubt: res?.doubt };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to resolve doubt." };
  }
}

/** Discard a doubt as teacher or admin directly in the database */
export async function discardDoubtAction(id: string, reason?: string): Promise<{ ok: boolean; doubt?: Doubt; error?: string }> {
  const token = await getAccessToken();
  try {
    const res = await apiCall<{ doubt: Doubt }>("/api/admin/doubts", token, {
      method: "PATCH",
      body: { id, action: "discard", status: "discarded", reason: reason || "Discarded as invalid or spam" },
    });
    invalidateClientCache("doubts:", "admin:doubts");
    return { ok: true, doubt: res?.doubt };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to discard doubt." };
  }
}

export const createDoubt = addDoubt;
export const deleteDoubt = removeDoubt;
