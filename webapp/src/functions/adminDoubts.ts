import {
  getSupabaseAdmin,
  HttpError,
  bearerToken,
  verifyStudentToken,
  backendSupabaseConfigured,
  isDevShortcutAllowed,
} from "../config/supabaseAdmin";
import { ADMIN_KEY_USER, hasAdminSession } from "../config/adminKey";
import {
  validateAnswer,
  toDoubtRecord,
  resolveDoubt,
  discardDoubt,
  memoryDoubts,
  type DoubtStatus,
} from "../services/doubtService";
import { RATE_LIMIT_MAX } from "../services/tutorService";
import { serverCache } from "../lib/serverCache";
import {
  asObject,
  fail,
  ok,
  toResponse,
  type BackendRequest,
  type BackendResponse,
} from "./http";

export const OVERDUE_THRESHOLD_MS = 48 * 60 * 60 * 1000; // 48 hours

export type AdminDoubtItem = {
  id: string;
  classLevel: 10 | 12;
  class_level: 10 | 12;
  subjectId: string;
  subject_id: string;
  text: string;
  status: DoubtStatus;
  answer: string | null;
  answeredBy: string | null;
  createdAt: number;
  answeredAt: number | null;
  is_overdue: boolean;
  isOverdue: boolean;
  ageHours: number;
  student: {
    id?: string | null;
    name: string | null;
    email: string | null;
  };
};

export type TutorDailyUsage = {
  date: string;
  studentQueries: number;
  tutorReplies: number;
  totalMessages: number;
  matchedCount: number;
};

export type TutorTopStudent = {
  studentId: string;
  name: string;
  email: string;
  classLevel: 10 | 12;
  queryCount: number;
  lastActiveAt: string;
};

export type TutorAuditLogItem = {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  classLevel: 10 | 12;
  role: "student" | "tutor";
  text: string;
  matched: boolean;
  createdAt: number;
  createdAtIso: string;
};

export type TutorTelemetry = {
  summary: {
    totalQueriesToday: number;
    totalQueriesAllTime: number;
    activeStudentsCount: number;
    syllabusMatchRate: number;
    rateLimitPerWindow: number;
  };
  dailyUsage: TutorDailyUsage[];
  topStudents: TutorTopStudent[];
  recentLogs: TutorAuditLogItem[];
};

/**
 * Teacher or Admin access verification:
 * - A valid admin-key session cookie
 * - The local 009/dev shortcut tokens
 * - A signed-in user whose profile role is 'teacher' or 'admin'
 */
export async function requireTeacherOrAdmin(
  req: BackendRequest
): Promise<{ userId: string | null; role: "teacher" | "admin" }> {
  if (hasAdminSession(req.headers["cookie"])) {
    return { userId: "admin", role: "admin" };
  }
  const token = bearerToken(req.headers["authorization"]);
  if (isDevShortcutAllowed() && token) {
    if (
      token === "admin" ||
      token === "009" ||
      token === "dev-admin-009" ||
      token === "admin-key"
    ) {
      return { userId: "admin", role: "admin" };
    }
    if (token === "teacher") {
      return { userId: "teacher", role: "teacher" };
    }
  }
  if (token && backendSupabaseConfigured) {
    const user = await verifyStudentToken(token);
    if (user.role === "teacher" || user.role === "admin") {
      return { userId: user.userId, role: user.role };
    }
    throw new HttpError(403, "Teacher or Admin access is required.");
  }
  // Fail closed: a missing service-role key must not turn every caller into staff.
  if (!backendSupabaseConfigured) {
    throw new HttpError(503, "Backend database is not configured.");
  }
  throw new HttpError(403, "Teacher or Admin access is required.");
}

const COLUMNS =
  "id, student_id, class_level, subject_id, text, status, answer, answered_by, created_at, answered_at";
const isIdValid = (s: unknown): s is string =>
  typeof s === "string" && s.trim().length > 0;

function computeIsOverdue(status: string, createdAtMs: number): boolean {
  const isPending = status === "open" || status === "pending";
  return isPending && Date.now() - createdAtMs > OVERDUE_THRESHOLD_MS;
}

async function fetchTutorTelemetry(): Promise<TutorTelemetry> {
  return serverCache.getOrFetch<TutorTelemetry>("tutor:telemetry", async () => fetchTutorTelemetryUncached(), { ttlMs: 120_000, staleWhileRevalidateMs: 240_000, tags: ["tutor-telemetry"] });
}

async function fetchTutorTelemetryUncached(): Promise<TutorTelemetry> {
  if (!backendSupabaseConfigured) {
    const todayStr = new Date().toISOString().split("T")[0];
    return {
      summary: {
        totalQueriesToday: 0,
        totalQueriesAllTime: 0,
        activeStudentsCount: 0,
        syllabusMatchRate: 100,
        rateLimitPerWindow: RATE_LIMIT_MAX,
      },
      dailyUsage: [
        {
          date: todayStr,
          studentQueries: 0,
          tutorReplies: 0,
          totalMessages: 0,
          matchedCount: 0,
        },
      ],
      topStudents: [],
      recentLogs: [],
    };
  }

  try {
    const db = getSupabaseAdmin();
    const { data: msgRows, error } = await db
      .from("tutor_messages")
      .select("id, student_id, class_level, role, text, matched, created_at")
      .order("created_at", { ascending: false })
      .limit(500);

    if (error || !Array.isArray(msgRows)) {
      return {
        summary: {
          totalQueriesToday: 0,
          totalQueriesAllTime: 0,
          activeStudentsCount: 0,
          syllabusMatchRate: 100,
          rateLimitPerWindow: RATE_LIMIT_MAX,
        },
        dailyUsage: [],
        topStudents: [],
        recentLogs: [],
      };
    }

    const studentIds = Array.from(
      new Set(msgRows.map((m) => String(m.student_id || "")).filter(Boolean))
    );

    const profileMap = new Map<
      string,
      { name: string; email: string; classLevel: 10 | 12 }
    >();
    if (studentIds.length > 0) {
      const { data: profs } = await db
        .from("profiles")
        .select("id, full_name, email, class_level")
        .in("id", studentIds);
      for (const p of profs ?? []) {
        profileMap.set(String(p.id), {
          name: String(p.full_name || "Student"),
          email: String(p.email || ""),
          classLevel: Number(p.class_level) === 12 ? 12 : 10,
        });
      }
    }

    const todayStr = new Date().toISOString().split("T")[0];
    const byDate = new Map<string, TutorDailyUsage>();
    const byStudent = new Map<
      string,
      { count: number; lastActiveAt: string; classLevel: 10 | 12 }
    >();

    let totalStudentQueries = 0;
    let totalQueriesToday = 0;
    let tutorRepliesCount = 0;
    let matchedRepliesCount = 0;

    for (const r of msgRows) {
      const createdIso = String(r.created_at || new Date().toISOString());
      const dateStr = createdIso.split("T")[0];
      const role: "student" | "tutor" =
        r.role === "student" ? "student" : "tutor";
      const sId = String(r.student_id || "unknown");
      const cls: 10 | 12 = Number(r.class_level) === 12 ? 12 : 10;

      const dayBucket = byDate.get(dateStr) ?? {
        date: dateStr,
        studentQueries: 0,
        tutorReplies: 0,
        totalMessages: 0,
        matchedCount: 0,
      };
      dayBucket.totalMessages += 1;
      if (role === "student") {
        dayBucket.studentQueries += 1;
        totalStudentQueries += 1;
        if (dateStr === todayStr) totalQueriesToday += 1;

        const stEntry = byStudent.get(sId);
        if (!stEntry) {
          byStudent.set(sId, {
            count: 1,
            lastActiveAt: createdIso,
            classLevel: cls,
          });
        } else {
          stEntry.count += 1;
          if (createdIso > stEntry.lastActiveAt) {
            stEntry.lastActiveAt = createdIso;
          }
        }
      } else {
        dayBucket.tutorReplies += 1;
        tutorRepliesCount += 1;
        if (r.matched) {
          dayBucket.matchedCount += 1;
          matchedRepliesCount += 1;
        }
      }
      byDate.set(dateStr, dayBucket);
    }

    const dailyUsage = Array.from(byDate.values())
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 14);

    const topStudents: TutorTopStudent[] = Array.from(byStudent.entries())
      .map(([studentId, stats]) => {
        const prof = profileMap.get(studentId);
        return {
          studentId,
          name: prof?.name ?? `Student (${studentId.slice(0, 6)})`,
          email: prof?.email ?? "",
          classLevel: prof?.classLevel ?? stats.classLevel,
          queryCount: stats.count,
          lastActiveAt: stats.lastActiveAt,
        };
      })
      .sort((a, b) => b.queryCount - a.queryCount)
      .slice(0, 15);

    const recentLogs: TutorAuditLogItem[] = msgRows.slice(0, 120).map((r) => {
      const sId = String(r.student_id || "unknown");
      const prof = profileMap.get(sId);
      const cls: 10 | 12 = Number(r.class_level) === 12 ? 12 : 10;
      const createdIso = String(r.created_at || new Date().toISOString());
      return {
        id: String(r.id),
        studentId: sId,
        studentName: prof?.name ?? `Student (${sId.slice(0, 6)})`,
        studentEmail: prof?.email ?? "",
        classLevel: cls,
        role: r.role === "student" ? "student" : "tutor",
        text: String(r.text || ""),
        matched: Boolean(r.matched),
        createdAt: new Date(createdIso).getTime(),
        createdAtIso: createdIso,
      };
    });

    const syllabusMatchRate =
      tutorRepliesCount > 0
        ? Math.round((matchedRepliesCount / tutorRepliesCount) * 100)
        : 100;

    return {
      summary: {
        totalQueriesToday,
        totalQueriesAllTime: totalStudentQueries,
        activeStudentsCount: byStudent.size,
        syllabusMatchRate,
        rateLimitPerWindow: RATE_LIMIT_MAX,
      },
      dailyUsage,
      topStudents,
      recentLogs,
    };
  } catch (err) {
    console.warn("fetchTutorTelemetry warning:", err);
    return {
      summary: {
        totalQueriesToday: 0,
        totalQueriesAllTime: 0,
        activeStudentsCount: 0,
        syllabusMatchRate: 100,
        rateLimitPerWindow: RATE_LIMIT_MAX,
      },
      dailyUsage: [],
      topStudents: [],
      recentLogs: [],
    };
  }
}

/**
 * /api/admin/doubts
 * - GET: returns all doubts with `is_overdue` (>48h pending) flags AND `tutorTelemetry` (daily Gemini API message counts, top active students, recent chat logs).
 * - PATCH / PUT: answers/resolves, edits doubt text or teacher answer, toggles status, or discards doubts.
 * - DELETE: permanently deletes an inappropriate doubt or discards it.
 */
async function fetchAdminDoubtsList(): Promise<AdminDoubtItem[]> {

      if (!backendSupabaseConfigured) {
        const doubts: AdminDoubtItem[] = memoryDoubts
          .map((r) => {
            const base = toDoubtRecord(r);
            const isOverdue = computeIsOverdue(base.status, base.createdAt);
            const ageHours = Math.max(
              0,
              Math.round((Date.now() - base.createdAt) / 3600_000)
            );
            return {
              ...base,
              class_level: base.classLevel,
              subject_id: base.subjectId,
              is_overdue: isOverdue,
              isOverdue,
              ageHours,
              student: {
                id: r.student_id ?? null,
                name: r.student_id ? `Student ${r.student_id}` : "Student",
                email: r.student_id
                  ? `${r.student_id}@school.edu`
                  : "student@school.edu",
              },
            };
          })
          .sort((a, b) => {
            const isResolvedA =
              a.status === "answered" ||
              a.status === "resolved" ||
              a.status === "discarded";
            const isResolvedB =
              b.status === "answered" ||
              b.status === "resolved" ||
              b.status === "discarded";
            return (
              Number(isResolvedA) - Number(isResolvedB) ||
              Number(b.isOverdue) - Number(a.isOverdue) ||
              b.createdAt - a.createdAt
            );
          });

        return doubts;
      }

      const db = getSupabaseAdmin();
      const { data, error } = await db
        .from("doubts")
        .select(COLUMNS)
        .order("created_at", { ascending: false })
        .limit(250);
      if (error) throw error;
      const rows = data ?? [];
      const ids = [
        ...new Set(rows.map((r) => r.student_id as string).filter(Boolean)),
      ];
      const { data: people } = ids.length
        ? await db
            .from("profiles")
            .select("id, full_name, email")
            .in("id", ids)
        : { data: [] };
      const who = new Map(
        (people ?? []).map((p) => [
          p.id as string,
          {
            id: p.id as string,
            name: p.full_name as string | null,
            email: p.email as string | null,
          },
        ])
      );

      const doubts: AdminDoubtItem[] = rows
        .map((r) => {
          const base = toDoubtRecord(r as never);
          const isOverdue = computeIsOverdue(base.status, base.createdAt);
          const ageHours = Math.max(
            0,
            Math.round((Date.now() - base.createdAt) / 3600_000)
          );
          return {
            ...base,
            class_level: base.classLevel,
            subject_id: base.subjectId,
            is_overdue: isOverdue,
            isOverdue,
            ageHours,
            student: who.get(r.student_id as string) ?? {
              id: (r.student_id as string) ?? null,
              name: null,
              email: null,
            },
          };
        })
        .sort((a, b) => {
          const isResolvedA =
            a.status === "answered" ||
            a.status === "resolved" ||
            a.status === "discarded";
          const isResolvedB =
            b.status === "answered" ||
            b.status === "resolved" ||
            b.status === "discarded";
          return (
            Number(isResolvedA) - Number(isResolvedB) ||
            Number(b.isOverdue) - Number(a.isOverdue) ||
            b.createdAt - a.createdAt
          );
        });

      return doubts;
    }

export async function handleAdminDoubts(
  req: BackendRequest
): Promise<BackendResponse> {
  try {
    const { userId } = await requireTeacherOrAdmin(req);
    const method = req.method.toUpperCase();

    if (method === "GET") {
      const [doubts, tutorTelemetry] = await Promise.all([
        serverCache.getOrFetch<AdminDoubtItem[]>(
          "doubts:admin:all",
          async () => fetchAdminDoubtsList(),
          { ttlMs: 120_000, staleWhileRevalidateMs: 240_000, tags: ["doubts"] }
        ),
        fetchTutorTelemetry(),
      ]);
      return ok({ doubts, tutorTelemetry });
    }

    if (method === "PATCH" || method === "PUT") {
      const body = asObject(req.body);
      const id = typeof body.id === "string" ? body.id.trim() : "";
      if (!isIdValid(id)) return fail(400, "Doubt id is not valid.");

      const isDiscard =
        body.action === "discard" || body.status === "discarded";
      if (isDiscard) {
        const reason =
          typeof body.reason === "string" && body.reason.trim()
            ? body.reason.trim()
            : typeof body.answer === "string" && body.answer.trim()
            ? body.answer.trim()
            : "Discarded as invalid or spam";
        const doubt = await discardDoubt(userId ?? "admin", id, reason);
        return ok({ doubt });
      }

      // Support moderating/editing question text, status toggles, or official resolution
      if (
        body.action === "moderate" ||
        body.action === "status" ||
        body.text !== undefined ||
        (body.status !== undefined && body.answer === undefined)
      ) {
        if (!backendSupabaseConfigured) {
          const target = memoryDoubts.find((d) => d.id === id);
          if (!target) return fail(404, "Doubt not found.");
          if (typeof body.text === "string" && body.text.trim().length >= 5) {
            target.text = body.text.trim();
          }
          if (typeof body.answer === "string") {
            target.answer = body.answer.trim() || null;
          }
          if (typeof body.status === "string") {
            target.status = body.status as DoubtStatus;
          }
          serverCache.invalidateByTags("doubts");
          return ok({ doubt: toDoubtRecord(target) });
        }

        const db = getSupabaseAdmin();
        const patch: Record<string, unknown> = {};
        if (typeof body.text === "string" && body.text.trim().length >= 5) {
          patch.text = body.text.trim();
        }
        if (body.answer !== undefined) {
          patch.answer =
            typeof body.answer === "string" && body.answer.trim()
              ? body.answer.trim()
              : null;
          patch.answered_at = patch.answer ? new Date().toISOString() : null;
        }
        if (
          typeof body.status === "string" &&
          ["open", "pending", "answered", "closed", "resolved", "discarded"].includes(
            body.status
          )
        ) {
          patch.status = body.status;
        }
        if (body.classLevel === 10 || body.classLevel === 12) {
          patch.class_level = body.classLevel;
        }

        const { data, error } = await db
          .from("doubts")
          .update(patch)
          .eq("id", id)
          .select(COLUMNS)
          .maybeSingle();
        if (error) throw error;
        if (!data) return fail(404, "Doubt not found.");
        serverCache.invalidateByTags("doubts");
        return ok({ doubt: toDoubtRecord(data as never) });
      }

      const answer = validateAnswer(body.answer);
      if (!answer.ok) return fail(400, answer.error);

      const doubt = await resolveDoubt(userId ?? "admin", id, answer.value);
      return ok({ doubt });
    }

    if (method === "DELETE") {
      const body = asObject(req.body);
      const id = String(
        body.id ?? req.query?.id ?? ""
      ).trim();
      if (!isIdValid(id)) return fail(400, "Doubt id is not valid.");

      const isPermanent =
        body.action === "delete" ||
        req.query?.action === "delete" ||
        body.permanent === true ||
        req.query?.permanent === "true";

      if (isPermanent) {
        if (!backendSupabaseConfigured) {
          const idx = memoryDoubts.findIndex((d) => d.id === id);
          if (idx !== -1) memoryDoubts.splice(idx, 1);
          serverCache.invalidateByTags("doubts");
        return ok({ ok: true, deletedId: id });
        }
        const db = getSupabaseAdmin();
        const { error } = await db.from("doubts").delete().eq("id", id);
        if (error) throw error;
        serverCache.invalidateByTags("doubts");
        return ok({ ok: true, deletedId: id });
      }

      const reason =
        typeof body.reason === "string" && body.reason.trim()
          ? body.reason.trim()
          : "Discarded by teacher/admin";
      const doubt = await discardDoubt(userId ?? "admin", id, reason);
      return ok({ doubt, ok: true });
    }

    return fail(405, "Method not allowed.");
  } catch (err) {
    return toResponse(err);
  }
}

export { ADMIN_KEY_USER };
