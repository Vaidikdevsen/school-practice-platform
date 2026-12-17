import { getSupabaseAdmin, HttpError, backendSupabaseConfigured } from "../config/supabaseAdmin";
import { serverCache } from "../lib/serverCache";

export const DOUBT_MIN = 10;
export const DOUBT_MAX = 600;

export type DoubtStatus = "open" | "pending" | "answered" | "closed" | "resolved" | "discarded";

export type DoubtRecord = {
  id: string;
  classLevel: 10 | 12;
  subjectId: string;
  text: string;
  status: DoubtStatus;
  answer: string | null;
  answeredBy: string | null;
  createdAt: number;
  answeredAt: number | null;
};

export type DoubtInput = { classLevel: 10 | 12; subjectId: string; text: string };

/** Pure check of a new doubt. Returns the cleaned input or an error message. */
export function validateDoubtInput(raw: { classLevel?: unknown; subjectId?: unknown; text?: unknown }): { ok: true; value: DoubtInput } | { ok: false; error: string } {
  if (raw.classLevel !== 10 && raw.classLevel !== 12) return { ok: false, error: "Class must be 10 or 12." };
  if (typeof raw.subjectId !== "string" || raw.subjectId.trim() === "") return { ok: false, error: "Choose a subject." };
  if (typeof raw.text !== "string") return { ok: false, error: "Write your doubt." };
  const text = raw.text.trim();
  if (text.length < DOUBT_MIN) return { ok: false, error: `Write at least ${DOUBT_MIN} characters so a teacher can understand your doubt.` };
  if (text.length > DOUBT_MAX) return { ok: false, error: `Keep your doubt under ${DOUBT_MAX} characters.` };
  return { ok: true, value: { classLevel: raw.classLevel, subjectId: raw.subjectId.trim(), text } };
}

/** Pure check of a teacher's answer. */
export function validateAnswer(raw: unknown): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== "string" || raw.trim() === "") return { ok: false, error: "Write an answer." };
  const answer = raw.trim();
  if (answer.length > 4000) return { ok: false, error: "Keep the answer under 4000 characters." };
  return { ok: true, value: answer };
}

type Row = {
  id: string;
  student_id?: string | null;
  class_level: 10 | 12;
  subject_id: string;
  text: string;
  status: DoubtStatus;
  answer: string | null;
  answered_by: string | null;
  created_at: string;
  answered_at: string | null;
};

export function toDoubtRecord(r: Row): DoubtRecord {
  return {
    id: r.id,
    classLevel: r.class_level,
    subjectId: r.subject_id,
    text: r.text,
    status: r.status,
    answer: r.answer,
    answeredBy: r.answered_by,
    createdAt: new Date(r.created_at).getTime(),
    answeredAt: r.answered_at ? new Date(r.answered_at).getTime() : null,
  };
}

const COLUMNS = "id, student_id, class_level, subject_id, text, status, answer, answered_by, created_at, answered_at";
const isIdValid = (s: unknown): s is string => typeof s === "string" && s.trim().length > 0;

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(val: unknown): val is string {
  return typeof val === "string" && UUID_REGEX.test(val);
}

// In-memory fallback (kept empty - no fake seed data)
export const memoryDoubts: Row[] = [];

export async function listDoubts(studentId?: string, role: string = "student"): Promise<DoubtRecord[]> {
  if (!backendSupabaseConfigured) {
    return memoryDoubts
      .filter((d) => !studentId || d.student_id === studentId || studentId === "admin" || studentId === "teacher")
      .map(toDoubtRecord);
  }

  // Load all recent doubts once into Server RAM and filter per-student/role in Node.js CPU
  const allRows = await serverCache.getOrFetch<Row[]>(
    "doubts:dataset:raw",
    async () => {
      const db = getSupabaseAdmin();
      const { data, error } = await db
        .from("doubts")
        .select(COLUMNS)
        .order("created_at", { ascending: false })
        .limit(250);
      if (error) throw error;
      return (data ?? []) as Row[];
    },
    {
      ttlMs: 150 * 1000,
      staleWhileRevalidateMs: 600 * 1000,
      tags: ["doubts"],
    }
  );

  // A student only ever sees their own doubts. The old code fell back to the full
  // list when they had none, which leaked every other student's questions and answers.
  if (studentId && role === "student") {
    return allRows
      .filter((r) => r.student_id === studentId)
      .map(toDoubtRecord);
  }

  return allRows.map(toDoubtRecord);
}

export async function createDoubt(
  studentId: string,
  input: DoubtInput,
  role: string = "student"
): Promise<DoubtRecord[]> {
  if (!backendSupabaseConfigured) {
    throw new HttpError(500, "Backend database is not configured.");
  }
  const db = getSupabaseAdmin();
  let effectiveStudentId = studentId;

  if (!isUuid(studentId)) {
    // If studentId is not a UUID (e.g. dev login / admin), link to an existing profile in public.profiles
    const { data: profile } = await db
      .from("profiles")
      .select("id")
      .eq("class_level", input.classLevel)
      .limit(1)
      .maybeSingle();

    if (profile?.id) {
      effectiveStudentId = profile.id;
    } else {
      const { data: anyProfile } = await db.from("profiles").select("id").limit(1).maybeSingle();
      if (anyProfile?.id) {
        effectiveStudentId = anyProfile.id;
      }
    }
  }

  const { error } = await db.from("doubts").insert({
    student_id: effectiveStudentId,
    class_level: input.classLevel,
    subject_id: input.subjectId,
    text: input.text,
    status: "open",
  });

  if (error) {
    // 23503 = foreign key violation: the subject does not exist
    if (error.code === "23503") throw new HttpError(400, "That subject does not exist.");
    throw error;
  }
  serverCache.invalidateByTags("doubts");
  return listDoubts(studentId, role);
}

export async function deleteDoubt(
  studentId: string,
  id: unknown,
  role: string = "student"
): Promise<DoubtRecord[]> {
  if (!isIdValid(id)) throw new HttpError(400, "Doubt id is not valid.");
  if (!backendSupabaseConfigured) {
    throw new HttpError(500, "Backend database is not configured.");
  }
  if (role === "student" && !isUuid(studentId)) {
    throw new HttpError(403, "You can only delete your own doubts.");
  }
  const db = getSupabaseAdmin();
  let query = db.from("doubts").delete().eq("id", id);
  if (isUuid(studentId)) {
    query = query.eq("student_id", studentId);
  }
  const { error } = await query;
  if (error) throw error;
  serverCache.invalidateByTags("doubts");
  return listDoubts(studentId, role);
}

/** Answer & Resolve a doubt. Sets status to 'resolved', stores answer, responder ID and answered_at timestamp. */
export async function resolveDoubt(responderId: string, id: unknown, answer: string): Promise<DoubtRecord> {
  if (!isIdValid(id)) throw new HttpError(400, "Doubt id is not valid.");
  if (!backendSupabaseConfigured) {
    throw new HttpError(500, "Backend database is not configured.");
  }
  const db = getSupabaseAdmin();
  const answeredBy = isUuid(responderId) ? responderId : null;
  const { data, error } = await db
    .from("doubts")
    .update({
      status: "resolved",
      answer,
      answered_by: answeredBy,
      answered_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select(COLUMNS)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(404, "Doubt not found.");
  serverCache.invalidateByTags("doubts");
  return toDoubtRecord(data as Row);
}

/** Discard / Dismiss a spam or invalid doubt. Sets status to 'discarded'. */
export async function discardDoubt(responderId: string, id: unknown, reason?: string): Promise<DoubtRecord> {
  if (!isIdValid(id)) throw new HttpError(400, "Doubt id is not valid.");
  if (!backendSupabaseConfigured) {
    throw new HttpError(500, "Backend database is not configured.");
  }
  const db = getSupabaseAdmin();
  const answeredBy = isUuid(responderId) ? responderId : null;
  const discardReason = reason?.trim() || null;
  const { data, error } = await db
    .from("doubts")
    .update({
      status: "discarded",
      answer: discardReason,
      answered_by: answeredBy,
      answered_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select(COLUMNS)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(404, "Doubt not found.");
  serverCache.invalidateByTags("doubts");
  return toDoubtRecord(data as Row);
}

export class DoubtService {
  static validateDoubtInput = validateDoubtInput;
  static validateAnswer = validateAnswer;
  static listDoubts = listDoubts;
  static createDoubt = createDoubt;
  static deleteDoubt = deleteDoubt;
  static resolveDoubt = resolveDoubt;
  static discardDoubt = discardDoubt;
}
