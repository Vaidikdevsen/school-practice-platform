import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getSupabaseAdmin, HttpError, backendSupabaseConfigured } from "../config/supabaseAdmin";
import { serverCache } from "../lib/serverCache";
import { isUuid } from "./doubtService";

export type AnnouncementPriority = "low" | "normal" | "urgent";
export type AnnouncementAuthorRole = "student" | "teacher" | "admin";

export type AnnouncementRecord = {
  id: string;
  title: string;
  content: string;
  targetClasses: string[];
  authorId: string;
  authorName: string;
  authorRole?: AnnouncementAuthorRole | null;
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

type Row = {
  id: string;
  title: string;
  content: string;
  target_classes: string[] | string | null;
  author_id: string | null;
  author_name: string | null;
  priority: AnnouncementPriority | null;
  is_active: boolean | null;
  is_pinned: boolean | null;
  expires_at: string | null;
  created_at: string;
  updated_at?: string | null;
};

const COLUMNS = "id, title, content, target_classes, author_id, author_name, priority, is_active, is_pinned, expires_at, created_at, updated_at";

const CUSTOM_ANNOUNCEMENTS_STORE_PATH = path.join(process.cwd(), ".data", "custom-announcements.json");
let memoryAnnouncementsStore: AnnouncementRecord[] | null = null;

export function parseStrictBoolean(val: unknown, fallback = false): boolean {
  if (typeof val === "boolean") return val;
  if (typeof val === "string") {
    const s = val.trim().toLowerCase();
    if (s === "true" || s === "1" || s === "yes") return true;
    if (s === "false" || s === "0" || s === "no" || s === "") return false;
  }
  if (typeof val === "number") return val !== 0;
  return fallback;
}

function loadLocalAnnouncementsStore(): AnnouncementRecord[] {
  if (memoryAnnouncementsStore) return memoryAnnouncementsStore;
  try {
    if (fs.existsSync(CUSTOM_ANNOUNCEMENTS_STORE_PATH)) {
      const raw = fs.readFileSync(CUSTOM_ANNOUNCEMENTS_STORE_PATH, "utf8");
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        memoryAnnouncementsStore = parsed.map((item: any) => ({
          ...item,
          isActive: parseStrictBoolean(item.isActive ?? item.is_active, true),
          isPinned: parseStrictBoolean(item.isPinned ?? item.is_pinned, false),
        }));
        return memoryAnnouncementsStore;
      }
    }
  } catch {
    // ignore read errors
  }
  memoryAnnouncementsStore = [];
  return memoryAnnouncementsStore;
}

function saveLocalAnnouncementsStore(items: AnnouncementRecord[]) {
  memoryAnnouncementsStore = items;
  try {
    if (items.length === 0) {
      if (fs.existsSync(CUSTOM_ANNOUNCEMENTS_STORE_PATH)) {
        fs.unlinkSync(CUSTOM_ANNOUNCEMENTS_STORE_PATH);
      }
      return;
    }
    fs.mkdirSync(path.dirname(CUSTOM_ANNOUNCEMENTS_STORE_PATH), { recursive: true });
    fs.writeFileSync(CUSTOM_ANNOUNCEMENTS_STORE_PATH, JSON.stringify(items, null, 2), "utf8");
  } catch (err) {
    console.warn("[announcementService] Failed to update local announcement store:", err);
  }
}

export function normalizeTargetClasses(raw: unknown): string[] {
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

export function toAnnouncementRecord(r: Row): AnnouncementRecord {
  return {
    id: String(r.id),
    title: String(r.title || ""),
    content: String(r.content || ""),
    targetClasses: normalizeTargetClasses(r.target_classes),
    authorId: String(r.author_id || "teacher"),
    authorName: r.author_name || "Teacher",
    authorRole: null,
    priority: validatePriority(r.priority),
    isActive: parseStrictBoolean(r.is_active, true),
    isPinned: parseStrictBoolean(r.is_pinned, false),
    expiresAt: r.expires_at || null,
    createdAt: r.created_at || new Date().toISOString(),
    updatedAt: r.updated_at || r.created_at || new Date().toISOString(),
  };
}

function normalizeAuthorRole(raw: unknown): AnnouncementAuthorRole | null {
  return raw === "student" || raw === "teacher" || raw === "admin" ? raw : null;
}

async function resolveAuthor(
  authorId: string,
  authorName?: string,
  authorRole?: AnnouncementAuthorRole
): Promise<{ id: string | null; name: string; role: AnnouncementAuthorRole | null }> {
  const fallbackName = authorName?.trim() || "Teacher";
  if (!backendSupabaseConfigured) {
    return { id: isUuid(authorId) ? authorId : null, name: fallbackName, role: authorRole ?? null };
  }

  try {
    const db = getSupabaseAdmin();
    if (isUuid(authorId)) {
      const { data } = await db.from("profiles").select("id, full_name, role").eq("id", authorId).maybeSingle();
      if (data?.id) {
        return {
          id: data.id,
          name: authorName?.trim() || data.full_name || "Teacher",
          role: normalizeAuthorRole(data.role) ?? authorRole ?? null,
        };
      }
    }

    // Prefer a profile with the authenticated role when resolving admin-key sessions.
    let profileQuery = db
      .from("profiles")
      .select("id, full_name, role")
      .in("role", ["teacher", "admin"])
      .limit(1);
    if (authorRole === "teacher" || authorRole === "admin") {
      profileQuery = profileQuery.eq("role", authorRole);
    }
    const { data: teacher } = await profileQuery.maybeSingle();
    if (teacher?.id) {
      return {
        id: teacher.id,
        name: authorName?.trim() || teacher.full_name || "Teacher",
        role: normalizeAuthorRole(teacher.role) ?? authorRole ?? null,
      };
    }

    const { data: anyProf } = await db.from("profiles").select("id, full_name, role").limit(1).maybeSingle();
    if (anyProf?.id) {
      return {
        id: anyProf.id,
        name: authorName?.trim() || anyProf.full_name || "Teacher",
        role: normalizeAuthorRole(anyProf.role) ?? authorRole ?? null,
      };
    }
  } catch {
    // ignore profile lookup errors
  }

  return { id: null, name: fallbackName, role: authorRole ?? null };
}

export function validatePriority(raw: unknown): AnnouncementPriority {
  if (raw === "urgent" || raw === "low" || raw === "normal") return raw;
  if (raw === "high") return "urgent";
  if (raw === "medium") return "normal";
  return "normal";
}

function sortAnnouncements(list: AnnouncementRecord[]): AnnouncementRecord[] {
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

/**
 * Lists all announcements for teacher/admin management (merging Supabase and local store).
 * Cached on the server (2.5 min fresh + 5 min SWR) and immediately invalidated on write.
 */
export async function listAllAnnouncements(forceRefresh = false): Promise<AnnouncementRecord[]> {
  return serverCache.getOrFetch<AnnouncementRecord[]>(
    "announcements:all",
    async () => {
      const localItems = loadLocalAnnouncementsStore();
      const dbItems: AnnouncementRecord[] = [];

      if (backendSupabaseConfigured) {
        try {
          const db = getSupabaseAdmin();
          const { data, error } = await db
            .from("announcements")
            .select(COLUMNS)
            .order("is_pinned", { ascending: false })
            .order("created_at", { ascending: false })
            .limit(100);

          if (!error && Array.isArray(data)) {
            const persistedIds = new Set<string>();
            for (const r of data as Row[]) {
              const record = toAnnouncementRecord(r);
              persistedIds.add(record.id);
              dbItems.push(record);
            }
            if (persistedIds.size > 0) {
              saveLocalAnnouncementsStore(localItems.filter((item) => !persistedIds.has(item.id)));
            }

            const authorIds = Array.from(
              new Set(dbItems.map((item) => item.authorId).filter(isUuid))
            );
            if (authorIds.length > 0) {
              const { data: authors, error: authorsError } = await db
                .from("profiles")
                .select("id, role")
                .in("id", authorIds);
              if (authorsError) {
                console.warn("[announcementService] Could not load announcement author roles:", authorsError);
              } else {
                const rolesById = new Map(
                  (authors ?? []).map((author) => [
                    String(author.id),
                    normalizeAuthorRole(author.role),
                  ])
                );
                for (const item of dbItems) {
                  item.authorRole = rolesById.get(item.authorId) ?? null;
                }
              }
            }
          }
        } catch {
          // Table might not exist yet or connection failed; fall back to localItems
        }
      }

      const byId = new Map<string, AnnouncementRecord>();
      for (const item of [...dbItems, ...localItems]) {
        const existing = byId.get(item.id);
        if (!existing) {
          byId.set(item.id, item);
        } else {
          // Prefer whichever record has the newer updatedAt timestamp so a recent unpin/edit wins
          const existingTime = new Date(existing.updatedAt || existing.createdAt || 0).getTime();
          const itemTime = new Date(item.updatedAt || item.createdAt || 0).getTime();
          if (itemTime > existingTime) {
            byId.set(item.id, item);
          }
        }
      }

      return sortAnnouncements(Array.from(byId.values()));
    },
    {
      ttlMs: 150 * 1000,
      staleWhileRevalidateMs: 300 * 1000,
      tags: ["announcements"],
      forceRefresh,
    }
  );
}

/** Lists active and unexpired announcements for students */
export async function listActiveAnnouncements(classLevel?: number | string): Promise<AnnouncementRecord[]> {
  const all = await listAllAnnouncements();
  const nowMs = Date.now();

  return all.filter((item) => {
    if (!item.isActive) return false;
    if (item.expiresAt) {
      const expMs = new Date(item.expiresAt).getTime();
      if (!Number.isNaN(expMs) && expMs <= nowMs) return false;
    }
    return matchesClassFilter(item.targetClasses, classLevel);
  });
}

/** Creates a new announcement in Supabase and local fallback store */
export async function createAnnouncement(
  authorId: string,
  authorName: string,
  input: AnnouncementInput,
  authorRole?: AnnouncementAuthorRole
): Promise<AnnouncementRecord> {
  const title = (input.title || "").trim();
  if (title.length < 3) throw new HttpError(400, "Announcement title must be at least 3 characters.");
  if (title.length > 255) throw new HttpError(400, "Announcement title must be under 255 characters.");

  const content = (input.content || "").trim();
  if (content.length < 5) throw new HttpError(400, "Announcement message must be at least 5 characters.");

  const priority = validatePriority(input.priority);
  const targetClasses = normalizeTargetClasses(input.targetClasses);
  const isPinned = parseStrictBoolean(input.isPinned, false);
  const isActive = parseStrictBoolean(input.isActive, true);
  const expiresAt = input.expiresAt ? new Date(input.expiresAt).toISOString() : null;
  const nowIso = new Date().toISOString();
  const id = randomUUID();

  const resolvedAuthor = await resolveAuthor(authorId, authorName || input.authorName, authorRole);

  let createdRecord: AnnouncementRecord | null = null;
  let persistedInDatabase = false;

  if (backendSupabaseConfigured) {
    try {
      const db = getSupabaseAdmin();
      const insertPayload: Record<string, unknown> = {
        id,
        title,
        content,
        target_classes: targetClasses,
        author_name: resolvedAuthor.name,
        priority,
        is_pinned: isPinned,
        is_active: isActive,
        expires_at: expiresAt,
        created_at: nowIso,
        updated_at: nowIso,
      };
      if (resolvedAuthor.id) {
        insertPayload.author_id = resolvedAuthor.id;
      }

      const { data, error } = await db
        .from("announcements")
        .insert(insertPayload)
        .select(COLUMNS)
        .single();

      if (!error && data) {
        createdRecord = toAnnouncementRecord(data as Row);
        persistedInDatabase = true;
      } else if (error && insertPayload.author_id) {
        // Retry without author_id if foreign key constraint failed
        delete insertPayload.author_id;
        const retry = await db
          .from("announcements")
          .insert(insertPayload)
          .select(COLUMNS)
          .single();
        if (!retry.error && retry.data) {
          createdRecord = toAnnouncementRecord(retry.data as Row);
          persistedInDatabase = true;
        }
      }
    } catch {
      // Fallback to local store below
    }
  }

  if (!createdRecord) {
    createdRecord = {
      id,
      title,
      content,
      targetClasses,
      authorId: resolvedAuthor.id || authorId || "teacher",
      authorName: resolvedAuthor.name,
      authorRole: resolvedAuthor.role,
      priority,
      isActive,
      isPinned,
      expiresAt,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  }

  if (!backendSupabaseConfigured) {
    const existing = loadLocalAnnouncementsStore().filter((a) => a.id !== createdRecord!.id);
    saveLocalAnnouncementsStore(persistedInDatabase ? existing : [createdRecord, ...existing]);
  }
  serverCache.invalidateByTags("announcements");

  return createdRecord;
}

/** Updates an announcement (e.g. toggle pin, active, edit details) */
export async function updateAnnouncement(
  id: string,
  updates: Partial<AnnouncementInput>
): Promise<AnnouncementRecord> {
  if (!id || typeof id !== "string") throw new HttpError(400, "Announcement id is required.");

  const nowIso = new Date().toISOString();
  const updatePayload: Record<string, unknown> = {
    updated_at: nowIso,
  };

  if (updates.title !== undefined) {
    const t = updates.title.trim();
    if (t.length < 3) throw new HttpError(400, "Title must be at least 3 characters.");
    updatePayload.title = t;
  }
  if (updates.content !== undefined) {
    const c = updates.content.trim();
    if (c.length < 5) throw new HttpError(400, "Message must be at least 5 characters.");
    updatePayload.content = c;
  }
  if (updates.priority !== undefined) {
    updatePayload.priority = validatePriority(updates.priority);
  }
  if (updates.targetClasses !== undefined) {
    updatePayload.target_classes = normalizeTargetClasses(updates.targetClasses);
  }
  if (updates.isPinned !== undefined) {
    updatePayload.is_pinned = parseStrictBoolean(updates.isPinned, false);
  }
  if (updates.isActive !== undefined) {
    updatePayload.is_active = parseStrictBoolean(updates.isActive, true);
  }
  if (updates.expiresAt !== undefined) {
    updatePayload.expires_at = updates.expiresAt ? new Date(updates.expiresAt).toISOString() : null;
  }

  let updatedRecord: AnnouncementRecord | null = null;

  if (backendSupabaseConfigured) {
    try {
      const db = getSupabaseAdmin();
      let { data, error } = await db
        .from("announcements")
        .update(updatePayload)
        .eq("id", id)
        .select(COLUMNS)
        .maybeSingle();

      if (error && "updated_at" in updatePayload) {
        const { updated_at: _omit, ...fallbackPayload } = updatePayload;
        const retry = await db
          .from("announcements")
          .update(fallbackPayload)
          .eq("id", id)
          .select("id, title, content, target_classes, author_id, author_name, priority, is_active, is_pinned, expires_at, created_at")
          .maybeSingle();
        data = retry.data as any;
        error = retry.error;
      }

      if (!error && data) {
        updatedRecord = {
          ...toAnnouncementRecord(data as Row),
          ...(updates.isPinned !== undefined
            ? { isPinned: parseStrictBoolean(updates.isPinned, false) }
            : {}),
          ...(updates.isActive !== undefined
            ? { isActive: parseStrictBoolean(updates.isActive, true) }
            : {}),
          updatedAt: nowIso,
        };
      }
    } catch {
      // Fallback to local store below
    }
  }

  if (backendSupabaseConfigured) {
    if (updatedRecord) {
      serverCache.invalidateByTags("announcements");
      return updatedRecord;
    }
    throw new HttpError(404, "Announcement not found.");
  }

  const localItems = loadLocalAnnouncementsStore();
  const localIdx = localItems.findIndex((a) => a.id === id);

  if (localIdx !== -1) {
    const current = localItems[localIdx];
    const merged: AnnouncementRecord = updatedRecord ?? {
      ...current,
      title: updates.title !== undefined ? updates.title.trim() : current.title,
      content: updates.content !== undefined ? updates.content.trim() : current.content,
      priority: updates.priority !== undefined ? validatePriority(updates.priority) : current.priority,
      targetClasses: updates.targetClasses !== undefined ? normalizeTargetClasses(updates.targetClasses) : current.targetClasses,
      isPinned: updates.isPinned !== undefined ? parseStrictBoolean(updates.isPinned, false) : current.isPinned,
      isActive: updates.isActive !== undefined ? parseStrictBoolean(updates.isActive, true) : current.isActive,
      expiresAt: updates.expiresAt !== undefined ? (updates.expiresAt ? new Date(updates.expiresAt).toISOString() : null) : current.expiresAt,
      updatedAt: nowIso,
    };
    localItems[localIdx] = merged;
    saveLocalAnnouncementsStore(localItems);
    serverCache.invalidateByTags("announcements");
    return merged;
  }

  throw new HttpError(404, "Announcement not found.");
}

/** Deletes an announcement */
export async function deleteAnnouncement(id: string): Promise<boolean> {
  if (!id || typeof id !== "string") throw new HttpError(400, "Announcement id is required.");

  if (backendSupabaseConfigured) {
    try {
      const db = getSupabaseAdmin();
      await db.from("announcements").delete().eq("id", id);
    } catch {
      // ignore db error if table doesn't exist
    }
  }

  if (!backendSupabaseConfigured) {
    const localItems = loadLocalAnnouncementsStore();
    const nextLocal = localItems.filter((a) => a.id !== id);
    saveLocalAnnouncementsStore(nextLocal);
  }
  serverCache.invalidateByTags("announcements");

  return true;
}
