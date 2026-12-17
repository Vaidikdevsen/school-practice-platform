import { apiCall, getAccessToken } from "./apiAuth";
import { invalidateClientCache, swrFetch } from "./clientCache";

export type AnnouncementPriority = "low" | "normal" | "urgent";

export type Announcement = {
  id: string;
  title: string;
  content: string;
  targetClasses: string[];
  authorId: string;
  authorName: string;
  authorRole?: "student" | "teacher" | "admin" | null;
  priority: AnnouncementPriority;
  isActive: boolean;
  isPinned: boolean;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AnnouncementInput = {
  title: string;
  content: string;
  targetClasses?: string[];
  priority?: AnnouncementPriority;
  isActive?: boolean;
  isPinned?: boolean;
  expiresAt?: string | null;
  authorName?: string;
};

type ListResponse = {
  announcements: Announcement[];
  announcement?: Announcement;
};

const LOCAL_ANNOUNCEMENTS_KEY = "boardprep.announcements.v1";
export const ANNOUNCEMENTS_SYNC_EVENT = "boardprep:announcements-sync";

function parseStrictBoolean(val: unknown, fallback = false): boolean {
  if (typeof val === "boolean") return val;
  if (typeof val === "string") {
    const s = val.trim().toLowerCase();
    if (s === "true" || s === "1" || s === "yes") return true;
    if (s === "false" || s === "0" || s === "no" || s === "") return false;
  }
  if (typeof val === "number") return val !== 0;
  return fallback;
}

function normalizeTargetClasses(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    const cleaned = raw.map((c) => String(c).trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned : ["all"];
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return ["all"];
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.map((c) => String(c).trim()).filter(Boolean);
          return cleaned.length > 0 ? cleaned : ["all"];
        }
      } catch {}
    }
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      const inner = trimmed.slice(1, -1);
      const parts = inner.split(",").map((s) => s.replace(/^["']|["']$/g, "").trim()).filter(Boolean);
      return parts.length > 0 ? parts : ["all"];
    }
    return trimmed.split(",").map((s) => s.trim()).filter(Boolean);
  }
  return ["all"];
}

function normalizeAnnouncementItem(item: any): Announcement {
  const rawActive = item.isActive !== undefined ? item.isActive : item.is_active;
  const rawPinned = item.isPinned !== undefined ? item.isPinned : item.is_pinned;
  const createdAt = item.createdAt ?? item.created_at ?? new Date().toISOString();
  return {
    ...item,
    id: String(item.id),
    title: String(item.title ?? ""),
    content: String(item.content ?? ""),
    targetClasses: normalizeTargetClasses(item.targetClasses ?? item.target_classes),
    authorId: String(item.authorId ?? item.author_id ?? "teacher"),
    authorName: String(item.authorName ?? item.author_name ?? "Teacher"),
    priority: item.priority === "urgent" || item.priority === "low" ? item.priority : "normal",
    isActive: parseStrictBoolean(rawActive, true),
    isPinned: parseStrictBoolean(rawPinned, false),
    expiresAt: item.expiresAt ?? item.expires_at ?? null,
    createdAt,
    updatedAt: item.updatedAt ?? item.updated_at ?? createdAt,
  };
}

function sortAnnouncements(list: Announcement[]): Announcement[] {
  return [...list].sort((a, b) => {
    const aPin = parseStrictBoolean(a.isPinned, false);
    const bPin = parseStrictBoolean(b.isPinned, false);
    if (aPin !== bPin) return aPin ? -1 : 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export function matchesClassFilter(targetClasses: string[], classLevel?: number | string): boolean {
  if (!classLevel || classLevel === "all") return true;
  const classes = normalizeTargetClasses(targetClasses).map((c) => c.toLowerCase());
  if (classes.length === 0 || classes.includes("all")) return true;
  const targetStr = String(classLevel).toLowerCase().trim();
  const numericMatch = targetStr.match(/10|12/);
  const baseClass = numericMatch ? numericMatch[0] : targetStr;
  return classes.some(
    (c) =>
      c === targetStr ||
      c === baseClass ||
      c.startsWith(baseClass) ||
      c.includes(`class ${baseClass}`) ||
      c.includes(`class-${baseClass}`)
  );
}

export function loadLocalAnnouncements(): Announcement[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_ANNOUNCEMENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sortAnnouncements(parsed.map(normalizeAnnouncementItem));
  } catch {
    return [];
  }
}

export function saveLocalAnnouncements(items: Announcement[]) {
  if (typeof window === "undefined") return;
  try {
    const sorted = sortAnnouncements(items.map(normalizeAnnouncementItem));
    localStorage.setItem(LOCAL_ANNOUNCEMENTS_KEY, JSON.stringify(sorted));
    invalidateClientCache("announcements:", "api:/api/announcements");
    window.dispatchEvent(new CustomEvent(ANNOUNCEMENTS_SYNC_EVENT, { detail: sorted }));
  } catch {
    // ignore storage quota errors
  }
}

function mergeAnnouncements(serverList: Announcement[], localList: Announcement[]): Announcement[] {
  const byId = new Map<string, Announcement>();
  for (const rawItem of [...serverList, ...localList]) {
    if (!rawItem || !rawItem.id) continue;
    const item = normalizeAnnouncementItem(rawItem);
    const existing = byId.get(item.id);
    if (!existing) {
      byId.set(item.id, item);
    } else {
      // If both server and local have the same item, prefer whichever has the newer updatedAt timestamp
      const existingTime = new Date(existing.updatedAt || existing.createdAt || 0).getTime();
      const itemTime = new Date(item.updatedAt || item.createdAt || 0).getTime();
      if (itemTime > existingTime) {
        byId.set(item.id, item);
      }
    }
  }
  return sortAnnouncements(Array.from(byId.values()));
}

async function fetchDirectFromSupabase(): Promise<Announcement[] | null> {
  // All announcement queries are handled and cached by the backend server (/api/announcements)
  return null;
}

/** Load active announcements for student view (filtered by class level) */
export async function loadStudentAnnouncements(
  classLevel?: number | string,
  onUpdate?: (list: Announcement[]) => void
): Promise<Announcement[]> {
  const cacheKey = `announcements:student:${classLevel ?? "all"}`;
  return swrFetch<Announcement[]>(
    cacheKey,
    async () => loadStudentAnnouncementsUncached(classLevel),
    {
      ttlMs: 150 * 1000,
      staleTtlMs: 30 * 60 * 1000,
      onUpdate,
    }
  );
}

async function loadStudentAnnouncementsUncached(classLevel?: number | string): Promise<Announcement[]> {
  const local = loadLocalAnnouncements();
  let combined = local;

  try {
    const token = await getAccessToken();
    const url = classLevel ? `/api/announcements?class=${encodeURIComponent(classLevel)}` : "/api/announcements";
    const res = await apiCall<ListResponse>(url, token, { forceNetwork: true });
    if (res && Array.isArray(res.announcements)) {
      combined = mergeAnnouncements(res.announcements, local);
      if (res.announcements.length > 0) {
        saveLocalAnnouncements(combined);
      }
    } else {
      const direct = await fetchDirectFromSupabase();
      if (direct) {
        combined = mergeAnnouncements(direct, local);
      }
    }
  } catch {
    const direct = await fetchDirectFromSupabase();
    if (direct) {
      combined = mergeAnnouncements(direct, local);
    }
  }

  const nowMs = Date.now();
  return combined.filter((item) => {
    if (!item.isActive) return false;
    if (item.expiresAt) {
      const expMs = new Date(item.expiresAt).getTime();
      if (!Number.isNaN(expMs) && expMs <= nowMs) return false;
    }
    return matchesClassFilter(item.targetClasses, classLevel);
  });
}

/** Load all announcements for teacher/admin management view */
export async function loadAllAnnouncements(
  onUpdate?: (list: Announcement[]) => void,
  forceNetwork = false
): Promise<Announcement[]> {
  return swrFetch<Announcement[]>(
    "announcements:all",
    async () => loadAllAnnouncementsUncached(forceNetwork),
    {
      ttlMs: 150 * 1000,
      staleTtlMs: 30 * 60 * 1000,
      onUpdate,
      forceNetwork,
    }
  );
}

async function loadAllAnnouncementsUncached(forceNetwork = false): Promise<Announcement[]> {
  const local = loadLocalAnnouncements();
  try {
    const token = await getAccessToken();
    const res = await apiCall<ListResponse>("/api/announcements?all=true", token, {
      forceNetwork: true,
    });
    if (res && Array.isArray(res.announcements)) {
      const merged = forceNetwork
        ? sortAnnouncements(res.announcements.map(normalizeAnnouncementItem))
        : mergeAnnouncements(res.announcements, local);
      if (merged.length > 0 || res.announcements.length === 0) {
        saveLocalAnnouncements(merged);
      }
      return merged;
    }
  } catch {
    // Fall back to direct Supabase or local storage
  }

  const direct = await fetchDirectFromSupabase();
  if (direct) {
    const merged = mergeAnnouncements(direct, local);
    saveLocalAnnouncements(merged);
    return merged;
  }

  return local;
}

/** Create a new announcement in Supabase (with instant local persistence fallback) */
export async function createAnnouncementAction(
  input: AnnouncementInput
): Promise<{ ok: boolean; announcement?: Announcement; announcements?: Announcement[]; error?: string }> {
  const title = (input.title || "").trim();
  const content = (input.content || "").trim();
  if (title.length < 3) {
    return { ok: false, error: "Announcement title must be at least 3 characters." };
  }
  if (content.length < 5) {
    return { ok: false, error: "Announcement message must be at least 5 characters." };
  }

  const nowIso = new Date().toISOString();
  const targetClasses = normalizeTargetClasses(input.targetClasses);
  const priority: AnnouncementPriority =
    input.priority === "urgent" || input.priority === "low" ? input.priority : "normal";
  const isPinned = parseStrictBoolean(input.isPinned, false);
  const isActive = parseStrictBoolean(input.isActive, true);

  const fallbackAnnouncement: Announcement = {
    id:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `ann-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    content,
    targetClasses,
    authorId: "teacher",
    authorName: input.authorName?.trim() || "Teacher",
    priority,
    isActive,
    isPinned,
    expiresAt: input.expiresAt ? new Date(input.expiresAt).toISOString() : null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const token = await getAccessToken();
  try {
    const res = await apiCall<ListResponse>("/api/announcements", token, {
      method: "POST",
      body: {
        ...input,
        title,
        content,
        targetClasses,
        priority,
        isPinned,
        isActive,
      },
    });

    if (res && (res.announcement || Array.isArray(res.announcements))) {
      const created = normalizeAnnouncementItem({
        ...(res.announcement ?? fallbackAnnouncement),
        isPinned,
        isActive,
      });
      const currentLocal = loadLocalAnnouncements().filter((a) => a.id !== created.id);
      const serverItems = (res.announcements ?? [created]).map((a) =>
        a.id === created.id ? created : normalizeAnnouncementItem(a)
      );
      const merged = mergeAnnouncements(serverItems, [created, ...currentLocal]);
      saveLocalAnnouncements(merged);
      return { ok: true, announcement: created, announcements: merged };
    }
  } catch (err) {
    // If validation error (400), return it; otherwise fall back to local persistence
    if (err instanceof Error && /at least|under|required/i.test(err.message)) {
      return { ok: false, error: err.message };
    }
  }

  const updatedLocal = mergeAnnouncements([fallbackAnnouncement], loadLocalAnnouncements());
  saveLocalAnnouncements(updatedLocal);
  return { ok: true, announcement: fallbackAnnouncement, announcements: updatedLocal };
}

/** Update an announcement (toggle pin, active status, edit content) */
export async function updateAnnouncementAction(
  id: string,
  updates: Partial<AnnouncementInput>
): Promise<{ ok: boolean; announcement?: Announcement; announcements?: Announcement[]; error?: string }> {
  const nowIso = new Date().toISOString();
  const applyUpdatesToItem = (item: Announcement): Announcement => {
    if (item.id !== id) return item;
    return {
      ...item,
      ...(updates.title !== undefined ? { title: updates.title.trim() } : {}),
      ...(updates.content !== undefined ? { content: updates.content.trim() } : {}),
      ...(updates.priority !== undefined ? { priority: updates.priority } : {}),
      ...(updates.targetClasses !== undefined
        ? { targetClasses: normalizeTargetClasses(updates.targetClasses) }
        : {}),
      ...(updates.isPinned !== undefined
        ? { isPinned: parseStrictBoolean(updates.isPinned, false) }
        : {}),
      ...(updates.isActive !== undefined
        ? { isActive: parseStrictBoolean(updates.isActive, true) }
        : {}),
      ...(updates.expiresAt !== undefined ? { expiresAt: updates.expiresAt } : {}),
      updatedAt: nowIso,
    };
  };

  const local = loadLocalAnnouncements();
  const updatedLocal = sortAnnouncements(local.map(applyUpdatesToItem));
  saveLocalAnnouncements(updatedLocal);

  const token = await getAccessToken();
  try {
    const res = await apiCall<ListResponse>("/api/announcements", token, {
      method: "PATCH",
      body: {
        id,
        ...updates,
        ...(updates.isPinned !== undefined
          ? { isPinned: parseStrictBoolean(updates.isPinned, false) }
          : {}),
        ...(updates.isActive !== undefined
          ? { isActive: parseStrictBoolean(updates.isActive, true) }
          : {}),
      },
    });
    if (res && Array.isArray(res.announcements)) {
      const patchedServerList = res.announcements
        .map(normalizeAnnouncementItem)
        .map(applyUpdatesToItem);
      const merged = mergeAnnouncements(patchedServerList, updatedLocal);
      saveLocalAnnouncements(merged);
      const updatedItem = merged.find((a) => a.id === id) ?? (res.announcement ? applyUpdatesToItem(normalizeAnnouncementItem(res.announcement)) : undefined);
      return { ok: true, announcement: updatedItem, announcements: merged };
    }
  } catch {
    // Local update already applied
  }

  return {
    ok: true,
    announcement: updatedLocal.find((a) => a.id === id),
    announcements: updatedLocal,
  };
}

/** Delete an announcement */
export async function deleteAnnouncementAction(
  id: string
): Promise<{ ok: boolean; announcements?: Announcement[]; error?: string }> {
  const remainingLocal = loadLocalAnnouncements().filter((a) => a.id !== id);
  saveLocalAnnouncements(remainingLocal);

  const token = await getAccessToken();
  try {
    const res = await apiCall<ListResponse>("/api/announcements", token, {
      method: "DELETE",
      body: { id },
    });
    if (res && Array.isArray(res.announcements)) {
      const filteredServer = res.announcements.filter((a) => a.id !== id);
      const merged = mergeAnnouncements(filteredServer, remainingLocal);
      saveLocalAnnouncements(merged);
      return { ok: true, announcements: merged };
    }
  } catch {
    // Local deletion already applied
  }

  return { ok: true, announcements: remainingLocal };
}
