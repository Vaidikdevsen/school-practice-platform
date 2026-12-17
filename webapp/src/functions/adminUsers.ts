import { cleanReason, MIN_REASON_LENGTH } from "../config/suspension";
import { applySuspension } from "./suspension";
import {
  getSupabaseAdmin,
  HttpError,
  bearerToken,
  verifyStudentToken,
  backendSupabaseConfigured,
  isDevShortcutAllowed,
} from "../config/supabaseAdmin";
import { hasAdminSession } from "../config/adminKey";
import { serverCache } from "../lib/serverCache";
import {
  asObject,
  fail,
  ok,
  toResponse,
  type BackendRequest,
  type BackendResponse,
} from "./http";

export type AdminUserRole = "student" | "teacher" | "admin";

export type AdminUserRecord = {
  id: string;
  full_name: string;
  fullName: string;
  email: string;
  reg_no: string | null;
  regNo: string | null;
  role: AdminUserRole;
  class_level: 10 | 12 | null;
  classLevel: 10 | 12 | null;
  section: string | null;
  subject: string | null;
  is_suspended: boolean;
  isSuspended: boolean;
  /** Why the account was suspended, who did it and when (empty until database/migrations/suspension.sql is run). */
  suspension_reason?: string | null;
  suspended_by?: string | null;
  suspended_at?: string | null;
  last_sign_in_at: string | null;
  lastSignInAt: string | null;
  created_at: string;
  createdAt: string;
  updated_at: string;
  updatedAt: string;
};

/**
 * Verifies that the request comes from an authenticated Admin (via adminKey cookie,
 * dev shortcut token, or a Supabase user with role === 'admin').
 * Teachers are deliberately NOT accepted here: they have their own teacher APIs.
 */
export async function requireAdminAccess(
  req: BackendRequest
): Promise<{ userId: string; role: "admin" | "teacher" }> {
  if (hasAdminSession(req.headers["cookie"])) {
    return { userId: "admin-key", role: "admin" };
  }
  const token = bearerToken(req.headers["authorization"]);
  if (
    token &&
    isDevShortcutAllowed() &&
    (token === "admin" ||
      token === "009" ||
      token === "dev-admin-009" ||
      token === "admin-key")
  ) {
    return { userId: "admin", role: "admin" };
  }
  if (token && backendSupabaseConfigured) {
    const user = await verifyStudentToken(token);
    if (user.role === "admin") {
      return { userId: user.userId, role: "admin" };
    }
    throw new HttpError(403, "Admin access is required.");
  }
  // Fail closed: an unconfigured backend is a deployment error, not a free admin pass.
  if (!backendSupabaseConfigured) {
    throw new HttpError(503, "Backend database is not configured.");
  }
  throw new HttpError(401, "Sign in with an admin account or admin key.");
}

function withTimeout<T>(promise: PromiseLike<T>, ms = 8000): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new HttpError(504, "Database request timed out. Please retry.")),
      ms
    );
    Promise.resolve(promise)
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

// Local fallback users for offline / unconfigured dev environments
const fallbackUsers: AdminUserRecord[] = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    full_name: "Aarav Sharma",
    fullName: "Aarav Sharma",
    email: "aarav.sharma@dps.edu.in",
    reg_no: "CBSE10-001",
    regNo: "CBSE10-001",
    role: "student",
    class_level: 10,
    classLevel: 10,
    section: "A",
    subject: null,
    is_suspended: false,
    isSuspended: false,
    last_sign_in_at: new Date(Date.now() - 2 * 3600_000).toISOString(),
    lastSignInAt: new Date(Date.now() - 2 * 3600_000).toISOString(),
    created_at: new Date(Date.now() - 30 * 86400_000).toISOString(),
    createdAt: new Date(Date.now() - 30 * 86400_000).toISOString(),
    updated_at: new Date(Date.now() - 2 * 3600_000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 3600_000).toISOString(),
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    full_name: "Diya Verma",
    fullName: "Diya Verma",
    email: "diya.verma@dps.edu.in",
    reg_no: "CBSE10-014",
    regNo: "CBSE10-014",
    role: "student",
    class_level: 10,
    classLevel: 10,
    section: "B",
    subject: null,
    is_suspended: false,
    isSuspended: false,
    last_sign_in_at: new Date(Date.now() - 5 * 3600_000).toISOString(),
    lastSignInAt: new Date(Date.now() - 5 * 3600_000).toISOString(),
    created_at: new Date(Date.now() - 28 * 86400_000).toISOString(),
    createdAt: new Date(Date.now() - 28 * 86400_000).toISOString(),
    updated_at: new Date(Date.now() - 5 * 3600_000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 3600_000).toISOString(),
  },
  {
    id: "11111111-1111-4111-8111-111111111103",
    full_name: "Rohan Nair",
    fullName: "Rohan Nair",
    email: "rohan.nair@dps.edu.in",
    reg_no: "CBSE12-008",
    regNo: "CBSE12-008",
    role: "student",
    class_level: null,
    classLevel: null,
    section: null,
    subject: null,
    is_suspended: false,
    isSuspended: false,
    last_sign_in_at: new Date(Date.now() - 1 * 3600_000).toISOString(),
    lastSignInAt: new Date(Date.now() - 1 * 3600_000).toISOString(),
    created_at: new Date(Date.now() - 25 * 86400_000).toISOString(),
    createdAt: new Date(Date.now() - 25 * 86400_000).toISOString(),
    updated_at: new Date(Date.now() - 1 * 3600_000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 3600_000).toISOString(),
  },
  {
    id: "11111111-1111-4111-8111-111111111104",
    full_name: "Ananya Iyer",
    fullName: "Ananya Iyer",
    email: "ananya.iyer@dps.edu.in",
    reg_no: "CBSE12-022",
    regNo: "CBSE12-022",
    role: "student",
    class_level: 12,
    classLevel: 12,
    section: "C",
    subject: null,
    is_suspended: false,
    isSuspended: false,
    last_sign_in_at: new Date(Date.now() - 12 * 3600_000).toISOString(),
    lastSignInAt: new Date(Date.now() - 12 * 3600_000).toISOString(),
    created_at: new Date(Date.now() - 21 * 86400_000).toISOString(),
    createdAt: new Date(Date.now() - 21 * 86400_000).toISOString(),
    updated_at: new Date(Date.now() - 12 * 3600_000).toISOString(),
    updatedAt: new Date(Date.now() - 12 * 3600_000).toISOString(),
  },
  {
    id: "11111111-1111-4111-8111-111111111105",
    full_name: "Priya Krishnan",
    fullName: "Priya Krishnan",
    email: "priya.krishnan@dps.edu.in",
    reg_no: "TCH-MATH-01",
    regNo: "TCH-MATH-01",
    role: "teacher",
    class_level: 10,
    classLevel: 10,
    section: null,
    subject: "Mathematics",
    is_suspended: false,
    isSuspended: false,
    last_sign_in_at: new Date(Date.now() - 30 * 60_000).toISOString(),
    lastSignInAt: new Date(Date.now() - 30 * 60_000).toISOString(),
    created_at: new Date(Date.now() - 60 * 86400_000).toISOString(),
    createdAt: new Date(Date.now() - 60 * 86400_000).toISOString(),
    updated_at: new Date(Date.now() - 30 * 60_000).toISOString(),
    updatedAt: new Date(Date.now() - 30 * 60_000).toISOString(),
  },
  {
    id: "11111111-1111-4111-8111-111111111106",
    full_name: "Dr. Rajesh Gupta",
    fullName: "Dr. Rajesh Gupta",
    email: "rajesh.gupta@dps.edu.in",
    reg_no: "ADM-001",
    regNo: "ADM-001",
    role: "admin",
    class_level: 12,
    classLevel: 12,
    section: "A",
    subject: null,
    is_suspended: false,
    isSuspended: false,
    last_sign_in_at: new Date().toISOString(),
    lastSignInAt: new Date().toISOString(),
    created_at: new Date(Date.now() - 90 * 86400_000).toISOString(),
    createdAt: new Date(Date.now() - 90 * 86400_000).toISOString(),
    updated_at: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const memorySuspendedIds = new Set<string>();

function normalizeRole(raw: unknown): AdminUserRole {
  if (raw === "teacher" || raw === "admin") return raw;
  return "student";
}

function normalizeClassLevel(raw: unknown): 10 | 12 | null {
  const num = Number(raw);
  if (num === 10 || num === 12) return num;
  return null;
}

function applyUserFilters(
  users: AdminUserRecord[],
  filters: { search?: string; role?: string; status?: string; classLevel?: string | number }
): AdminUserRecord[] {
  const q = (filters.search ?? "").trim().toLowerCase();
  const roleFilter = (filters.role ?? "").trim().toLowerCase();
  const statusFilter = (filters.status ?? "").trim().toLowerCase();
  const classFilter =
    filters.classLevel !== undefined &&
    filters.classLevel !== null &&
    String(filters.classLevel).trim() !== "" &&
    String(filters.classLevel).toLowerCase() !== "all"
      ? Number(filters.classLevel)
      : null;

  return users.filter((u) => {
    if (
      roleFilter &&
      roleFilter !== "all" &&
      roleFilter !== "students" &&
      roleFilter !== "teachers" &&
      roleFilter !== "admins"
    ) {
      if (u.role !== roleFilter) return false;
    } else if (roleFilter === "students") {
      if (u.role !== "student") return false;
    } else if (roleFilter === "teachers") {
      if (u.role !== "teacher") return false;
    } else if (roleFilter === "admins") {
      if (u.role !== "admin") return false;
    }

    if (statusFilter === "active" && u.is_suspended) return false;
    if (statusFilter === "suspended" && !u.is_suspended) return false;

    if (classFilter === 10 || classFilter === 12) {
      if (u.class_level !== classFilter) return false;
    }

    if (q) {
      const hay = [
        u.full_name,
        u.email,
        u.reg_no ?? "",
        u.section ?? "",
        u.subject ?? "",
        u.role,
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });
}

function computeSummary(allUsers: AdminUserRecord[]) {
  return {
    total: allUsers.length,
    students: allUsers.filter((u) => u.role === "student").length,
    teachers: allUsers.filter((u) => u.role === "teacher").length,
    admins: allUsers.filter((u) => u.role === "admin").length,
    class10: allUsers.filter((u) => u.class_level === 10).length,
    class12: allUsers.filter((u) => u.class_level === 12).length,
    suspended: allUsers.filter((u) => u.is_suspended).length,
  };
}

export async function listAdminUsers(filters: {
  search?: string;
  role?: string;
  status?: string;
  classLevel?: string | number;
} = {}): Promise<{
  users: AdminUserRecord[];
  summary: ReturnType<typeof computeSummary>;
}> {
  if (!backendSupabaseConfigured) {
    const filtered = applyUserFilters(fallbackUsers, filters);
    return { users: filtered, summary: computeSummary(fallbackUsers) };
  }

  const mergedUsers = await serverCache.getOrFetch<AdminUserRecord[]>(
    "users:merged:all",
    async () => fetchAllMergedUsersFromDb(),
    { ttlMs: 180_000, staleWhileRevalidateMs: 300_000, tags: ["users", "users:merged"] }
  );

  const filtered = applyUserFilters(mergedUsers, filters);
  return {
    users: filtered,
    summary: computeSummary(mergedUsers),
  };
}

/** The written reasons of suspended accounts. Best effort: before the suspension migration is run this is simply empty. */
async function loadSuspensionDetails(): Promise<Map<string, { suspension_reason: string | null; suspended_by: string | null; suspended_at: string | null }>> {
  const map = new Map<string, { suspension_reason: string | null; suspended_by: string | null; suspended_at: string | null }>();
  try {
    const { data, error } = await getSupabaseAdmin()
      .from("profiles")
      .select("id, suspension_reason, suspended_by, suspended_at")
      .eq("is_suspended", true)
      .limit(500);
    if (!error) {
      for (const r of data ?? []) {
        map.set(String(r.id), {
          suspension_reason: r.suspension_reason ?? null,
          suspended_by: r.suspended_by ?? null,
          suspended_at: r.suspended_at ?? null,
        });
      }
    }
  } catch {
    /* no reasons to show */
  }
  return map;
}

async function fetchAllMergedUsersFromDb(): Promise<AdminUserRecord[]> {

  const db = getSupabaseAdmin();
  const suspensionDetails = await loadSuspensionDetails();

  // Fetch public.profiles and auth.users concurrently
  let [profilesRes, authUsersRes] = await Promise.all([
    withTimeout(
      db
        .from("profiles")
        .select(
          "id, full_name, email, reg_no, role, class_level, section, subject, is_suspended, created_at, updated_at"
        )
        .order("created_at", { ascending: false })
        .limit(500)
    ),
    withTimeout(
      db.auth.admin.listUsers({ page: 1, perPage: 500 }).catch(() => ({
        data: { users: [] },
        error: null,
      }))
    ),
  ]);

  if (profilesRes.error) {
    profilesRes = (await withTimeout(
      db
        .from("profiles")
        .select(
          "id, full_name, email, reg_no, role, class_level, section, subject, created_at, updated_at"
        )
        .order("created_at", { ascending: false })
        .limit(500)
    )) as typeof profilesRes;
  }

  if (profilesRes.error) {
    throw new HttpError(500, `Failed to load user profiles: ${profilesRes.error.message}`);
  }

  const authMap = new Map<
    string,
    {
      email?: string;
      bannedUntil?: string | null;
      lastSignInAt?: string | null;
      meta?: Record<string, any>;
      createdAt?: string;
    }
  >();

  for (const au of authUsersRes?.data?.users ?? []) {
    authMap.set(au.id, {
      email: au.email,
      bannedUntil: (au as any).banned_until ?? null,
      lastSignInAt: au.last_sign_in_at ?? null,
      meta: (au.user_metadata as Record<string, any>) ?? {},
      createdAt: au.created_at,
    });
  }

  const mergedUsers: AdminUserRecord[] = [];
  const seenIds = new Set<string>();

  for (const row of profilesRes.data ?? []) {
    const id = String(row.id);
    seenIds.add(id);
    const authInfo = authMap.get(id);
    const email = String(row.email || authInfo?.email || "");
    const fullName = String(
      row.full_name ||
        authInfo?.meta?.full_name ||
        (email ? email.split("@")[0] : "User")
    );
    const regNo =
      row.reg_no !== undefined && row.reg_no !== null
        ? String(row.reg_no)
        : authInfo?.meta?.reg_no
        ? String(authInfo.meta.reg_no)
        : null;
    const role = normalizeRole(row.role);
    const classLevel =
      role === "admin"
        ? null
        : normalizeClassLevel(row.class_level ?? authInfo?.meta?.class_level) ?? 10;
    const section =
      role === "teacher" || role === "admin"
        ? null
        : row.section
        ? String(row.section)
        : authInfo?.meta?.section
        ? String(authInfo.meta.section)
        : "A";
    const subject =
      role === "teacher"
        ? row.subject
          ? String(row.subject)
          : authInfo?.meta?.subject
          ? String(authInfo.meta.subject)
          : "Mathematics"
        : null;

    const bannedUntil = authInfo?.bannedUntil
      ? new Date(authInfo.bannedUntil).getTime()
      : 0;
    const isSuspended =
      Boolean((row as any).is_suspended) ||
      memorySuspendedIds.has(id) ||
      Boolean(authInfo?.meta?.is_suspended) ||
      (bannedUntil > Date.now());

    const createdAt = String(
      row.created_at || authInfo?.createdAt || new Date().toISOString()
    );
    const updatedAt = String(row.updated_at || createdAt);
    const lastSignInAt = authInfo?.lastSignInAt ?? null;

    mergedUsers.push({
      id,
      full_name: fullName,
      fullName,
      email,
      reg_no: regNo,
      regNo,
      role,
      class_level: classLevel,
      classLevel,
      section,
      subject,
      is_suspended: isSuspended,
      isSuspended,
      ...(isSuspended ? suspensionDetails.get(id) : undefined),
      last_sign_in_at: lastSignInAt,
      lastSignInAt,
      created_at: createdAt,
      createdAt,
      updated_at: updatedAt,
      updatedAt,
    });
  }

  // Also include any auth.users not yet present in public.profiles
  for (const [id, authInfo] of authMap.entries()) {
    if (seenIds.has(id)) continue;
    const email = String(authInfo.email || "");
    const fullName = String(
      authInfo.meta?.full_name || (email ? email.split("@")[0] : "User")
    );
    const role: AdminUserRole = "student";
    const classLevel = normalizeClassLevel(authInfo.meta?.class_level) ?? 10;
    const bannedUntil = authInfo.bannedUntil
      ? new Date(authInfo.bannedUntil).getTime()
      : 0;
    const isSuspended =
      memorySuspendedIds.has(id) ||
      Boolean(authInfo.meta?.is_suspended) ||
      bannedUntil > Date.now();
    const createdAt = String(authInfo.createdAt || new Date().toISOString());

    mergedUsers.push({
      id,
      full_name: fullName,
      fullName,
      email,
      reg_no: authInfo.meta?.reg_no ? String(authInfo.meta.reg_no) : null,
      regNo: authInfo.meta?.reg_no ? String(authInfo.meta.reg_no) : null,
      role,
      class_level: classLevel,
      classLevel,
      section: String(authInfo.meta?.section || "A"),
      subject: null,
      is_suspended: isSuspended,
      isSuspended,
      last_sign_in_at: authInfo.lastSignInAt ?? null,
      lastSignInAt: authInfo.lastSignInAt ?? null,
      created_at: createdAt,
      createdAt,
      updated_at: createdAt,
      updatedAt: createdAt,
    });
  }

  return mergedUsers;
}

export async function updateAdminUser(input: {
  id: string;
  role?: AdminUserRole;
  classLevel?: 10 | 12 | null;
  section?: string | null;
  subject?: string | null;
  fullName?: string;
  email?: string;
  regNo?: string | null;
  isSuspended?: boolean;
  /** Required when suspending: what the student is told. */
  suspensionReason?: string | null;
}): Promise<AdminUserRecord> {
  const userId = (input.id || "").trim();
  if (!userId) throw new HttpError(400, "User ID is required.");
  const suspensionReason = input.isSuspended === true ? cleanReason(input.suspensionReason) : null;
  if (input.isSuspended === true && !suspensionReason) {
    throw new HttpError(400, `Write why this account is being suspended (at least ${MIN_REASON_LENGTH} characters). The person will see it when they try to sign in.`);
  }

  if (
    input.role !== undefined &&
    input.role !== "student" &&
    input.role !== "teacher" &&
    input.role !== "admin"
  ) {
    throw new HttpError(400, "Role must be student, teacher, or admin.");
  }

  if (
    input.classLevel !== undefined &&
    input.classLevel !== null &&
    Number(input.classLevel) !== 10 &&
    Number(input.classLevel) !== 12
  ) {
    throw new HttpError(400, "Class level must be 10 or 12.");
  }

  if (!backendSupabaseConfigured) {
    const idx = fallbackUsers.findIndex((u) => u.id === userId);
    if (idx === -1) throw new HttpError(404, "User not found.");
    const existing = fallbackUsers[idx];
    const nextRole = input.role ?? existing.role;
    const nextClass =
      nextRole === "admin"
        ? null
        : input.classLevel !== undefined
        ? (Number(input.classLevel) as 10 | 12)
        : existing.class_level;
    const nextSection =
      nextRole === "teacher" || nextRole === "admin"
        ? null
        : input.section !== undefined
        ? input.section?.trim() || "A"
        : existing.section || "A";
    const nextSubject =
      nextRole === "teacher"
        ? input.subject !== undefined
          ? input.subject?.trim() || "Mathematics"
          : existing.subject || "Mathematics"
        : null;
    const nextName =
      input.fullName !== undefined ? input.fullName.trim() : existing.full_name;
    const nextEmail =
      input.email !== undefined ? input.email.trim().toLowerCase() : existing.email;
    if (input.email !== undefined && !EMAIL_REGEX.test(nextEmail)) {
      throw new HttpError(400, "A valid email address is required.");
    }
    if (
      input.email !== undefined &&
      fallbackUsers.some((u) => u.id !== userId && u.email.toLowerCase() === nextEmail)
    ) {
      throw new HttpError(409, `A user with email "${nextEmail}" already exists.`);
    }
    const nextRegNo =
      input.regNo !== undefined ? input.regNo : existing.reg_no;
    const nextSuspended =
      input.isSuspended !== undefined ? Boolean(input.isSuspended) : existing.is_suspended;

    const updated: AdminUserRecord = {
      ...existing,
      full_name: nextName,
      fullName: nextName,
      email: nextEmail,
      reg_no: nextRegNo,
      regNo: nextRegNo,
      role: nextRole,
      class_level: nextClass,
      classLevel: nextClass,
      section: nextSection,
      subject: nextSubject,
      is_suspended: nextSuspended,
      isSuspended: nextSuspended,
      updated_at: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    fallbackUsers[idx] = updated;
    serverCache.invalidateByTags("users", "auth");
    return updated;
  }

  const db = getSupabaseAdmin();

  // Fetch existing profile row first
  let { data: currentProfile, error: fetchErr } = await withTimeout(
    db
      .from("profiles")
      .select(
        "id, full_name, email, reg_no, role, class_level, section, subject, is_suspended, created_at, updated_at"
      )
      .eq("id", userId)
      .maybeSingle()
  );
  if (fetchErr) {
    const fallbackFetch = await withTimeout(
      db
        .from("profiles")
        .select(
          "id, full_name, email, reg_no, role, class_level, section, subject, created_at, updated_at"
        )
        .eq("id", userId)
        .maybeSingle()
    );
    if (fallbackFetch.error) throw new HttpError(500, fallbackFetch.error.message);
    currentProfile = fallbackFetch.data ? ({ ...fallbackFetch.data, is_suspended: false } as any) : null;
  }

  const nextRole: AdminUserRole =
    input.role ?? normalizeRole(currentProfile?.role);
  const nextClassLevel: 10 | 12 | null =
    nextRole === "admin"
      ? null
      : input.classLevel !== undefined
      ? input.classLevel === null
        ? null
        : (Number(input.classLevel) as 10 | 12)
      : normalizeClassLevel(currentProfile?.class_level) ?? 10;

  // Respect enforce_profile_role_fields() trigger in public.profiles
  const nextSection =
    nextRole === "teacher" || nextRole === "admin"
      ? null
      : (input.section !== undefined
          ? input.section?.trim()
          : currentProfile?.section?.trim()) || "A";

  const nextSubject =
    nextRole === "teacher"
      ? (input.subject !== undefined
          ? input.subject?.trim()
          : currentProfile?.subject?.trim()) || "Mathematics"
      : null;

  const updatePayload: Record<string, unknown> = {
    role: nextRole,
    class_level: nextClassLevel,
    section: nextSection,
    subject: nextSubject,
    updated_at: new Date().toISOString(),
  };

  if (input.fullName !== undefined && input.fullName.trim()) {
    updatePayload.full_name = input.fullName.trim();
  }
  if (input.email !== undefined) {
    const nextEmail = input.email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(nextEmail)) {
      throw new HttpError(400, "A valid email address is required.");
    }
    const { data: emailOwner, error: emailCheckError } = await withTimeout(
      db
        .from("profiles")
        .select("id")
        .ilike("email", nextEmail)
        .neq("id", userId)
        .maybeSingle()
    );
    if (emailCheckError) {
      throw new HttpError(500, `Failed to check email address: ${emailCheckError.message}`);
    }
    if (emailOwner) {
      throw new HttpError(409, `A user with email "${nextEmail}" already exists.`);
    }
    updatePayload.email = nextEmail;
  }
  if (input.regNo !== undefined) {
    updatePayload.reg_no = input.regNo ? input.regNo.trim() : null;
  }
  if (input.isSuspended !== undefined) {
    updatePayload.is_suspended = Boolean(input.isSuspended);
  }

  let { data: updatedRow, error: updErr } = await withTimeout(
    db
      .from("profiles")
      .update(updatePayload)
      .eq("id", userId)
      .select(
        "id, full_name, email, reg_no, role, class_level, section, subject, is_suspended, created_at, updated_at"
      )
      .maybeSingle()
  );

  if (updErr && "is_suspended" in updatePayload) {
    const { is_suspended: _omit, ...fallbackPayload } = updatePayload;
    const fallbackUpd = await withTimeout(
      db
        .from("profiles")
        .update(fallbackPayload)
        .eq("id", userId)
        .select(
          "id, full_name, email, reg_no, role, class_level, section, subject, created_at, updated_at"
        )
        .maybeSingle()
    );
    updatedRow = fallbackUpd.data ? ({ ...fallbackUpd.data, is_suspended: Boolean(input.isSuspended) } as any) : null;
    updErr = fallbackUpd.error;
  } else if (updErr) {
    const fallbackUpd = await withTimeout(
      db
        .from("profiles")
        .update(updatePayload)
        .eq("id", userId)
        .select(
          "id, full_name, email, reg_no, role, class_level, section, subject, created_at, updated_at"
        )
        .maybeSingle()
    );
    updatedRow = fallbackUpd.data ? ({ ...fallbackUpd.data, is_suspended: false } as any) : null;
    updErr = fallbackUpd.error;
  }

  if (updErr) {
    throw new HttpError(500, `Could not update profile: ${updErr.message}`);
  }
  if (!updatedRow) {
    throw new HttpError(404, "User profile not found.");
  }

  if (input.isSuspended !== undefined) {
    if (input.isSuspended) {
      memorySuspendedIds.add(userId);
    } else {
      memorySuspendedIds.delete(userId);
    }
  }

  // Save the reason (or clear it on restore) and make sure the sign-in service agrees with the flag.
  if (input.isSuspended !== undefined && /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(userId)) {
    await applySuspension(userId, { suspended: input.isSuspended, reason: suspensionReason, by: "School admin" });
  }

  // Sync metadata and ban/suspension state to auth.users
  try {
    const authPatch: Record<string, unknown> = {
      user_metadata: {
        full_name: updatedRow.full_name,
        role: nextRole,
        class_level: nextClassLevel,
        section: nextSection,
        subject: nextSubject,
        reg_no: updatedRow.reg_no,
        ...(input.isSuspended !== undefined
          ? { is_suspended: Boolean(input.isSuspended) }
          : {}),
      },
    };
    if (input.isSuspended !== undefined) {
      authPatch.ban_duration = input.isSuspended ? "87600h" : "none";
    }
    if (input.email !== undefined) {
      authPatch.email = input.email.trim().toLowerCase();
      authPatch.email_confirm = true;
    }
    const { error: authUpdateError } = await withTimeout(
      db.auth.admin.updateUserById(userId, authPatch as any)
    );
    if (authUpdateError && input.email !== undefined) {
      throw new HttpError(500, `Could not update auth email: ${authUpdateError.message}`);
    }
  } catch (error) {
    if (error instanceof HttpError) throw error;
    if (input.email !== undefined) {
      throw new HttpError(
        500,
        `Could not update auth email: ${error instanceof Error ? error.message : String(error)}`
      );
    }
    // Non-email auth metadata may also be synchronized by the profiles trigger.
  }

  const isSuspended =
    input.isSuspended !== undefined
      ? Boolean(input.isSuspended)
      : Boolean((updatedRow as any).is_suspended) ||
        Boolean((currentProfile as any)?.is_suspended) ||
        memorySuspendedIds.has(userId);

  serverCache.invalidateByTags("users", "auth");
  const cLevel = normalizeClassLevel(updatedRow.class_level);
  const fullName = String(updatedRow.full_name || "User");
  const regNo = updatedRow.reg_no ? String(updatedRow.reg_no) : null;
  const createdAt = String(updatedRow.created_at || new Date().toISOString());
  const updatedAt = String(updatedRow.updated_at || new Date().toISOString());

  return {
    id: String(updatedRow.id),
    full_name: fullName,
    fullName,
    email: String(updatedRow.email || ""),
    reg_no: regNo,
    regNo,
    role: normalizeRole(updatedRow.role),
    class_level: cLevel,
    classLevel: cLevel,
    section:
      normalizeRole(updatedRow.role) === "admin" || !updatedRow.section
        ? null
        : String(updatedRow.section),
    subject:
      normalizeRole(updatedRow.role) === "admin" || !updatedRow.subject
        ? null
        : String(updatedRow.subject),
    is_suspended: isSuspended,
    isSuspended,
    last_sign_in_at: null,
    lastSignInAt: null,
    created_at: createdAt,
    createdAt,
    updated_at: updatedAt,
    updatedAt,
  };
}

export async function resetUserProgress(userId: string): Promise<{
  ok: true;
  action: "reset_progress";
  userId: string;
  deletedAttempts: number;
  message: string;
}> {
  const id = (userId || "").trim();
  if (!id) throw new HttpError(400, "User ID is required to reset progress.");

  if (!backendSupabaseConfigured) {
    return {
      ok: true,
      action: "reset_progress",
      userId: id,
      deletedAttempts: 0,
      message: "Cleared student mock test attempts and in-progress state.",
    };
  }

  const db = getSupabaseAdmin();

  // Clear test_attempts (which cascades to attempt_answers), test_progress, and daily_attempts
  const [attemptsDel, progressDel, dailyDel] = await Promise.all([
    withTimeout(
      db.from("test_attempts").delete({ count: "exact" }).eq("student_id", id)
    ),
    withTimeout(db.from("test_progress").delete().eq("student_id", id)),
    withTimeout(db.from("daily_attempts").delete().eq("student_id", id)),
  ]);

  if (attemptsDel.error) {
    throw new HttpError(
      500,
      `Failed to clear test attempts: ${attemptsDel.error.message}`
    );
  }
  if (progressDel.error) {
    throw new HttpError(
      500,
      `Failed to clear test progress: ${progressDel.error.message}`
    );
  }
  if (dailyDel.error) {
    // Non-fatal if daily_attempts table doesn't exist yet
    console.warn("daily_attempts reset warning:", dailyDel.error.message);
  }

  return {
    ok: true,
    action: "reset_progress",
    userId: id,
    deletedAttempts: (serverCache.invalidateByTags("attempts", `attempts:${id}`, `progress:${id}`), attemptsDel.count ?? 0),
    message: "Cleared all mock test attempts, saved test progress, and daily attempts.",
  };
}


export type CreateAdminUserInput = {
  fullName?: string;
  full_name?: string;
  email: string;
  role?: AdminUserRole;
  classLevel?: 10 | 12 | null;
  class_level?: 10 | 12 | null;
  section?: string | null;
  subject?: string | null;
  regNo?: string | null;
  reg_no?: string | null;
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function createAdminUser(
  input: CreateAdminUserInput
): Promise<AdminUserRecord> {
  const rawName = (input.fullName ?? input.full_name ?? "").trim();
  if (!rawName) {
    throw new HttpError(400, "Full name is required.");
  }

  const rawEmail = (input.email ?? "").trim().toLowerCase();
  if (!rawEmail || !EMAIL_REGEX.test(rawEmail)) {
    throw new HttpError(400, "A valid email address is required.");
  }

  const rawRole = (input.role ?? "student").trim().toLowerCase() as AdminUserRole;
  if (rawRole !== "student" && rawRole !== "teacher" && rawRole !== "admin") {
    throw new HttpError(400, "Role must be student, teacher, or admin.");
  }

  const rawClass =
    input.classLevel !== undefined ? input.classLevel : input.class_level;
  let classLevel: 10 | 12 | null = null;
  if (rawRole !== "admin" && rawClass !== undefined && rawClass !== null && String(rawClass).trim() !== "") {
    const cNum = Number(rawClass);
    if (cNum !== 10 && cNum !== 12) {
      throw new HttpError(400, "Class level must be 10 or 12.");
    }
    classLevel = cNum;
  } else if (rawRole === "student") {
    classLevel = 10;
  }

  const section =
    rawRole === "teacher" || rawRole === "admin"
      ? null
      : (input.section !== undefined && input.section !== null && String(input.section).trim() !== "")
      ? String(input.section).trim()
      : "A";

  const subject =
    rawRole === "teacher"
      ? (input.subject !== undefined && input.subject !== null && String(input.subject).trim() !== "")
        ? String(input.subject).trim()
        : "Mathematics"
      : null;

  let regNo = (input.regNo ?? input.reg_no ?? "").trim();
  if (!regNo) {
    const randSuffix = Math.floor(100 + Math.random() * 900);
    if (rawRole === "teacher") {
      regNo = `TCH-${randSuffix}`;
    } else if (rawRole === "admin") {
      regNo = `ADM-${randSuffix}`;
    } else {
      regNo = `CBSE${classLevel ?? 10}-${randSuffix}`;
    }
  }

  if (!backendSupabaseConfigured) {
    const exists = fallbackUsers.some(
      (u) => u.email.toLowerCase() === rawEmail
    );
    if (exists) {
      throw new HttpError(409, `A user with email "${rawEmail}" already exists.`);
    }

    const id =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `user-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const now = new Date().toISOString();
    const newUser: AdminUserRecord = {
      id,
      full_name: rawName,
      fullName: rawName,
      email: rawEmail,
      reg_no: regNo,
      regNo: regNo,
      role: rawRole,
      class_level: classLevel,
      classLevel: classLevel,
      section,
      subject,
      is_suspended: false,
      isSuspended: false,
      last_sign_in_at: null,
      lastSignInAt: null,
      created_at: now,
      createdAt: now,
      updated_at: now,
      updatedAt: now,
    };
    fallbackUsers.unshift(newUser);
    serverCache.invalidateByTags("users", "auth");
    return newUser;
  }

  const db = getSupabaseAdmin();

  // Check if profile with email already exists
  const { data: existingProf, error: checkErr } = await withTimeout(
    db.from("profiles").select("id, email").ilike("email", rawEmail).maybeSingle()
  );
  if (checkErr) {
    throw new HttpError(500, `Failed to check existing users: ${checkErr.message}`);
  }
  if (existingProf) {
    throw new HttpError(409, `A user with email "${rawEmail}" already exists.`);
  }

  // Create user in auth.users
  const { data: authData, error: authErr } = await withTimeout(
    db.auth.admin.createUser({
      email: rawEmail,
      email_confirm: true,
      user_metadata: {
        full_name: rawName,
        role: rawRole,
        class_level: classLevel,
        section,
        subject,
        reg_no: regNo,
      },
    })
  );

  if (authErr) {
    const msg = authErr.message.toLowerCase();
    if (msg.includes("already registered") || msg.includes("already exists")) {
      throw new HttpError(409, `A user with email "${rawEmail}" already exists in Auth.`);
    }
    throw new HttpError(500, `Failed to create auth user: ${authErr.message}`);
  }

  const userId = authData.user.id;

  // Upsert profile in public.profiles to guarantee fields match
  let { data: profileRow, error: profErr } = await withTimeout(
    db
      .from("profiles")
      .upsert(
        {
          id: userId,
          full_name: rawName,
          email: rawEmail,
          reg_no: regNo,
          role: rawRole,
          class_level: classLevel,
          section,
          subject,
          is_suspended: false,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      )
      .select(
        "id, full_name, email, reg_no, role, class_level, section, subject, is_suspended, created_at, updated_at"
      )
      .maybeSingle()
  );

  if (profErr) {
    const fallbackCreate = await withTimeout(
      db
        .from("profiles")
        .upsert(
          {
            id: userId,
            full_name: rawName,
            email: rawEmail,
            reg_no: regNo,
            role: rawRole,
            class_level: classLevel,
            section,
            subject,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "id" }
        )
        .select(
          "id, full_name, email, reg_no, role, class_level, section, subject, created_at, updated_at"
        )
        .maybeSingle()
    );
    profileRow = fallbackCreate.data ? ({ ...fallbackCreate.data, is_suspended: false } as any) : null;
    profErr = fallbackCreate.error;
  }

  if (profErr) {
    console.warn("Profile upsert warning after auth creation:", profErr.message);
  }

  serverCache.invalidateByTags("users", "auth");
  const cLevel = normalizeClassLevel(profileRow?.class_level ?? classLevel);
  const fullName = String(profileRow?.full_name || rawName);
  const savedRegNo = profileRow?.reg_no ? String(profileRow.reg_no) : regNo;
  const createdAt = String(
    profileRow?.created_at || authData.user.created_at || new Date().toISOString()
  );
  const updatedAt = String(profileRow?.updated_at || createdAt);

  return {
    id: userId,
    full_name: fullName,
    fullName,
    email: rawEmail,
    reg_no: savedRegNo,
    regNo: savedRegNo,
    role: rawRole,
    class_level: cLevel,
    classLevel: cLevel,
    section: rawRole === "teacher" ? null : (profileRow?.section ?? section),
    subject: rawRole === "teacher" ? (profileRow?.subject ?? subject) : null,
    is_suspended: false,
    isSuspended: false,
    last_sign_in_at: null,
    lastSignInAt: null,
    created_at: createdAt,
    createdAt,
    updated_at: updatedAt,
    updatedAt,
  };
}

export async function createAdminUsersBulk(
  userInputs: CreateAdminUserInput[]
): Promise<{
  ok: true;
  createdCount: number;
  users: AdminUserRecord[];
  errors: Array<{ email?: string; error: string }>;
}> {
  if (!Array.isArray(userInputs) || userInputs.length === 0) {
    throw new HttpError(400, "Users list is required and cannot be empty.");
  }
  if (userInputs.length > 500) {
    throw new HttpError(400, "Cannot create more than 500 users at once.");
  }

  const created: AdminUserRecord[] = [];
  const errors: Array<{ email?: string; error: string }> = [];

  for (const input of userInputs) {
    try {
      const user = await createAdminUser(input);
      created.push(user);
    } catch (err: any) {
      errors.push({
        email: input.email || "Unknown",
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return {
    ok: true,
    createdCount: created.length,
    users: created,
    errors,
  };
}

export async function deleteAdminUser(userId: string): Promise<{
  ok: true;
  action: "delete_user";
  userId: string;
  message: string;
}> {
  const id = (userId || "").trim();
  if (!id) throw new HttpError(400, "User ID is required to delete user.");

  if (!backendSupabaseConfigured) {
    const idx = fallbackUsers.findIndex((u) => u.id === id);
    if (idx !== -1) fallbackUsers.splice(idx, 1);
    memorySuspendedIds.delete(id);
    return {
      ok: true,
      action: "delete_user",
      userId: id,
      message: "User account deleted.",
    };
  }

  const db = getSupabaseAdmin();

  // 1. Delete via supabaseAdmin.auth.admin.deleteUser()
  try {
    await withTimeout(db.auth.admin.deleteUser(id));
  } catch (err: any) {
    console.warn("auth.admin.deleteUser warning:", err?.message);
  }

  // 2. Ensure profile row is also deleted from public.profiles
  const { error: profErr } = await withTimeout(
    db.from("profiles").delete().eq("id", id)
  );
  if (profErr) {
    throw new HttpError(500, `Failed to delete user profile: ${profErr.message}`);
  }

  memorySuspendedIds.delete(id);
  serverCache.invalidateByTags("users", "auth");

  return {
    ok: true,
    action: "delete_user",
    userId: id,
    message: "User account permanently deleted from Auth and Profiles.",
  };
}

/**
 * Handler for /api/admin/users (GET, PATCH, DELETE)
 */
export async function handleAdminUsers(
  req: BackendRequest
): Promise<BackendResponse> {
  try {
    await requireAdminAccess(req);
    const method = req.method.toUpperCase();
    const body = asObject(req.body);

    if (method === "GET") {
      const search = req.query?.search ?? req.query?.q ?? "";
      const role = req.query?.role ?? "all";
      const status = req.query?.status ?? "all";
      const classLevel =
        req.query?.class_level ?? req.query?.classLevel ?? req.query?.class ?? "";

      const result = await listAdminUsers({ search, role, status, classLevel });
      return ok(result);
    }

    if (method === "POST") {
      const usersList = Array.isArray(req.body)
        ? req.body
        : Array.isArray(body.users)
        ? body.users
        : null;

      if (usersList) {
        const result = await createAdminUsersBulk(usersList as CreateAdminUserInput[]);
        return ok(result);
      }

      const rawEmail = String(body.email ?? "").trim();
      const rawName = String(body.full_name ?? body.fullName ?? "").trim();
      const rawRole = body.role !== undefined ? String(body.role).trim() : undefined;
      const rawClass =
        body.class_level !== undefined ? body.class_level : body.classLevel;
      const section = body.section !== undefined ? String(body.section) : undefined;
      const subject = body.subject !== undefined ? String(body.subject) : undefined;
      const regNo =
        body.reg_no !== undefined
          ? String(body.reg_no)
          : body.regNo !== undefined
          ? String(body.regNo)
          : undefined;
      const user = await createAdminUser({
        fullName: rawName,
        email: rawEmail,
        role: rawRole as AdminUserRole,
        classLevel: rawClass as any,
        section,
        subject,
        regNo,
      });

      return ok({ ok: true, user });
    }

    if (method === "PATCH" || method === "PUT") {
      const id = String(body.id ?? body.userId ?? req.query?.id ?? "").trim();
      if (!id) return fail(400, "User ID is required.");

      const rawRole = body.role !== undefined ? String(body.role).trim() : undefined;
      const role =
        rawRole === "student" || rawRole === "teacher" || rawRole === "admin"
          ? rawRole
          : undefined;
      if (rawRole !== undefined && !role) {
        return fail(400, "Role must be student, teacher, or admin.");
      }

      const rawClass =
        body.class_level !== undefined ? body.class_level : body.classLevel;
      let classLevel: 10 | 12 | null | undefined = undefined;
      if (rawClass !== undefined) {
        if (rawClass === null || rawClass === "") {
          classLevel = null;
        } else {
          const cNum = Number(rawClass);
          if (cNum !== 10 && cNum !== 12) {
            return fail(400, "Class level must be 10 or 12.");
          }
          classLevel = cNum;
        }
      }

      const section =
        body.section !== undefined
          ? body.section === null
            ? null
            : String(body.section)
          : undefined;

      const subject =
        body.subject !== undefined
          ? body.subject === null
            ? null
            : String(body.subject)
          : undefined;

      const fullName =
        body.full_name !== undefined
          ? String(body.full_name)
          : body.fullName !== undefined
          ? String(body.fullName)
          : undefined;
      const email = body.email !== undefined ? String(body.email) : undefined;

      const regNo =
        body.reg_no !== undefined
          ? body.reg_no === null
            ? null
            : String(body.reg_no)
          : body.regNo !== undefined
          ? body.regNo === null
            ? null
            : String(body.regNo)
          : undefined;

      const rawSuspended =
        body.is_suspended !== undefined
          ? body.is_suspended
          : body.isSuspended !== undefined
          ? body.isSuspended
          : body.suspended;
      const isSuspended =
        rawSuspended !== undefined ? Boolean(rawSuspended) : undefined;

      const user = await updateAdminUser({
        id,
        suspensionReason: body.suspension_reason !== undefined ? String(body.suspension_reason) : body.suspensionReason !== undefined ? String(body.suspensionReason) : undefined,
        role,
        classLevel,
        section,
        subject,
        fullName,
        email,
        regNo,
        isSuspended,
      });

      return ok({ ok: true, user });
    }

    if (method === "DELETE") {
      const action = String(
        req.query?.action ?? body.action ?? "delete_user"
      ).trim();
      const userId = String(
        req.query?.userId ??
          req.query?.id ??
          body.userId ??
          body.id ??
          ""
      ).trim();

      if (!userId) {
        return fail(400, "User ID is required.");
      }

      if (action === "reset_progress") {
        const res = await resetUserProgress(userId);
        return ok(res);
      }

      if (action === "delete_user" || action === "delete") {
        const res = await deleteAdminUser(userId);
        return ok(res);
      }

      return fail(
        400,
        "Invalid delete action. Supported actions: 'reset_progress' or 'delete_user'."
      );
    }

    return fail(405, "Method not allowed.");
  } catch (err) {
    return toResponse(err);
  }
}
