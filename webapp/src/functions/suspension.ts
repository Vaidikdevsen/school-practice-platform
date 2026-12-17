import { backendSupabaseConfigured, bearerToken, getSupabaseAdmin, HttpError, verifyStudentToken } from "../config/supabaseAdmin";
import { cleanReason, MIN_REASON_LENGTH, type SuspensionInfo } from "../config/suspension";
import { serverCache } from "../lib/serverCache";
import { requireTeacherOrAdmin } from "./adminDoubts";
import { asObject, fail, ok, toResponse, type BackendRequest, type BackendResponse } from "./http";

/*
 * Suspending and restoring accounts, and telling a suspended person why.
 *
 *   GET  /api/suspension              signed in: is my account suspended, and why
 *   GET  /api/suspension?email&regNo  before a code is sent: the same answer, but only when BOTH details match one account
 *   POST /api/suspension              teacher or admin: suspend (a written reason is required) or restore
 *   GET  /api/teacher/students        the students a teacher can suspend
 *
 * A suspended account is switched off in three places: the profile flag (the API refuses it), the sign-in service (it is
 * banned, so its sessions die and no new code works) and the reason is saved for the message the student sees.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NONE: SuspensionInfo = { suspended: false, reason: null, by: null, at: null };

type ProfileRow = {
  id: string;
  full_name?: string | null;
  email?: string | null;
  reg_no?: string | null;
  role?: string | null;
  class_level?: number | null;
  section?: string | null;
  is_suspended?: boolean | null;
  suspension_reason?: string | null;
  suspended_at?: string | null;
  suspended_by?: string | null;
};

const FULL = "id, full_name, email, reg_no, role, class_level, section, is_suspended, suspension_reason, suspended_at, suspended_by";
const BASIC = "id, full_name, email, reg_no, role, class_level, section, is_suspended";

const toInfo = (row: ProfileRow | null | undefined): SuspensionInfo =>
  row?.is_suspended
    ? { suspended: true, reason: row.suspension_reason ?? null, by: row.suspended_by ?? null, at: row.suspended_at ?? null }
    : NONE;

/** Switches an account off or back on. Used by the teacher/admin action and by the automatic 3-warning rule. */
export async function applySuspension(userId: string, o: { suspended: boolean; reason?: string | null; by?: string | null }): Promise<void> {
  if (!UUID.test(userId)) throw new HttpError(400, "That is not a real account.");
  const db = getSupabaseAdmin();
  const patch = o.suspended
    ? { is_suspended: true, suspension_reason: o.reason ?? null, suspended_at: new Date().toISOString(), suspended_by: o.by ?? null }
    : { is_suspended: false, suspension_reason: null, suspended_at: null, suspended_by: null };
  let { error } = await db.from("profiles").update(patch).eq("id", userId);
  if (error) {
    // The reason columns arrive with database/migrations/suspension.sql. Until it is run, still switch the account itself.
    ({ error } = await db.from("profiles").update({ is_suspended: patch.is_suspended }).eq("id", userId));
  }
  if (error) throw new HttpError(500, `Could not update the account: ${error.message}`);
  try {
    await db.auth.admin.updateUserById(userId, { ban_duration: o.suspended ? "87600h" : "none" } as never);
  } catch {
    /* the profile flag already stops the API */
  }
  serverCache.invalidateByTags("users", "auth");
}

async function readProfile(id: string): Promise<ProfileRow | null> {
  const db = getSupabaseAdmin();
  let res = await db.from("profiles").select(FULL).eq("id", id).maybeSingle();
  if (res.error) res = await db.from("profiles").select(BASIC).eq("id", id).maybeSingle();
  return (res.data as ProfileRow | null) ?? null;
}

async function statusByToken(jwt: string): Promise<SuspensionInfo> {
  const { data, error } = await getSupabaseAdmin().auth.getUser(jwt);
  if (error || !data.user) throw new HttpError(401, "Your sign-in has expired. Please sign in again.");
  return toInfo(await readProfile(data.user.id));
}

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

async function statusByDetails(email: string, regNo: string): Promise<SuspensionInfo> {
  const db = getSupabaseAdmin();
  const mail = email.trim().toLowerCase();
  const reg = regNo.trim();
  if (!mail || !reg || mail.length > 254 || reg.length > 40) return NONE;
  let res: { data: any; error: any } = await db.from("profiles").select(FULL).ilike("email", escapeLike(mail)).eq("reg_no", reg).limit(1);
  if (res.error) res = await db.from("profiles").select(BASIC).ilike("email", escapeLike(mail)).eq("reg_no", reg).limit(1);
  return toInfo((res.data as ProfileRow[] | null)?.[0]);
}

// --- a small per-address limit on the public lookup, so it cannot be used to guess accounts quickly ---
const lookups = new Map<string, number[]>();
function limitLookups(ip: string) {
  const now = Date.now();
  const recent = (lookups.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  if (recent.length >= 20) throw new HttpError(429, "Too many tries. Please wait a few minutes.");
  lookups.set(ip, [...recent, now]);
  if (lookups.size > 5000) lookups.clear();
}
const addressOf = (req: BackendRequest) => (req.headers["x-real-ip"] || req.headers["x-forwarded-for"]?.split(",")[0] || "unknown").trim();

// --- who may suspend whom ---
async function teacherClassLabels(userId: string): Promise<Set<string> | null> {
  if (!UUID.test(userId)) return null;
  const mine = await getSupabaseAdmin().from("teacher_classes").select("class_label").eq("teacher_id", userId);
  return !mine.error && mine.data && mine.data.length > 0 ? new Set(mine.data.map((r) => String(r.class_label))) : null;
}
const labelOf = (p: ProfileRow) => `${p.class_level ?? ""}-${(p.section ?? "A").trim() || "A"}`;

async function staffName(staff: { userId: string | null; role: "teacher" | "admin" }): Promise<string> {
  if (staff.role === "admin" && !UUID.test(staff.userId ?? "")) return "School admin";
  const row = staff.userId && UUID.test(staff.userId) ? await readProfile(staff.userId) : null;
  const name = row?.full_name?.trim();
  return `${name || (staff.role === "admin" ? "School admin" : "A teacher")}${staff.role === "teacher" ? " (teacher)" : " (admin)"}`;
}

async function suspendOrRestore(req: BackendRequest): Promise<BackendResponse> {
  const staff = await requireTeacherOrAdmin(req);
  if (!backendSupabaseConfigured) throw new HttpError(503, "Backend database is not configured.");
  const body = asObject(req.body);
  const studentId = typeof body.studentId === "string" ? body.studentId.trim() : "";
  const action = body.action === "restore" ? "restore" : body.action === "suspend" ? "suspend" : null;
  if (!UUID.test(studentId)) return fail(400, "Choose a real account.");
  if (!action) return fail(400, "Say whether to suspend or restore.");
  if (studentId === staff.userId) return fail(400, "You cannot suspend your own account.");

  const target = await readProfile(studentId);
  if (!target) return fail(404, "That account was not found.");
  if (target.role === "admin") return fail(403, "An admin account cannot be suspended here.");
  if (staff.role === "teacher") {
    if (target.role !== "student") return fail(403, "Teachers can only suspend students.");
    const mine = await teacherClassLabels(staff.userId ?? "");
    if (mine && !mine.has(labelOf(target))) return fail(403, "That student is not in one of your classes.");
  }

  if (action === "restore") {
    await applySuspension(studentId, { suspended: false });
    return ok({ ok: true, ...NONE }, 200, "no-store");
  }
  const reason = cleanReason(body.reason);
  if (!reason) return fail(400, `Write why this account is being suspended (at least ${MIN_REASON_LENGTH} characters). The student will see it.`);
  const by = await staffName(staff);
  await applySuspension(studentId, { suspended: true, reason, by });
  return ok({ ok: true, suspended: true, reason, by, at: new Date().toISOString() }, 200, "no-store");
}

export async function handleSuspension(req: BackendRequest): Promise<BackendResponse> {
  try {
    const method = req.method.toUpperCase();
    if (method === "POST") return await suspendOrRestore(req);
    if (method !== "GET") return fail(405, "Method not allowed.");
    if (!backendSupabaseConfigured) return ok(NONE, 200, "no-store");

    const jwt = bearerToken(req.headers["authorization"]);
    if (jwt) return ok(await statusByToken(jwt), 200, "no-store");

    const email = req.query?.email ?? "";
    const regNo = req.query?.regNo ?? "";
    limitLookups(addressOf(req));
    return ok(await statusByDetails(email, regNo), 200, "no-store");
  } catch (err) {
    return toResponse(err);
  }
}

/** GET /api/teacher/students: the students this teacher can suspend (all of them for an admin or a teacher with no classes set). */
export async function handleTeacherStudents(req: BackendRequest): Promise<BackendResponse> {
  try {
    if (req.method.toUpperCase() !== "GET") return fail(405, "Method not allowed.");
    const staff = await requireTeacherOrAdmin(req);
    if (!backendSupabaseConfigured) throw new HttpError(503, "Backend database is not configured.");
    const db = getSupabaseAdmin();
    let res: { data: any; error: any } = await db.from("profiles").select(FULL).eq("role", "student").order("class_level").order("full_name").limit(3000);
    if (res.error) res = await db.from("profiles").select(BASIC).eq("role", "student").order("class_level").order("full_name").limit(3000);
    if (res.error) throw new HttpError(500, `Could not read students: ${res.error.message}`);
    const mine = staff.role === "teacher" ? await teacherClassLabels(staff.userId ?? "") : null;
    const students = ((res.data ?? []) as ProfileRow[])
      .filter((p) => !mine || mine.has(labelOf(p)))
      .map((p) => ({
        id: p.id,
        name: p.full_name ?? "Student",
        regNo: p.reg_no ?? "",
        classLevel: p.class_level ?? null,
        section: (p.section ?? "A").trim() || "A",
        suspended: Boolean(p.is_suspended),
        reason: p.suspension_reason ?? null,
        by: p.suspended_by ?? null,
        at: p.suspended_at ?? null,
      }));
    return ok({ students }, 200, "no-store");
  } catch (err) {
    return toResponse(err);
  }
}
