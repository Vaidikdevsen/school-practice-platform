import { backendSupabaseConfigured, getSupabaseAdmin, HttpError } from "../config/supabaseAdmin";
import { ok, fail, toResponse, type BackendRequest, type BackendResponse } from "./http";
import { requireAdminAccess } from "./adminUsers";

/* Admin: which classes (like "10-A") a teacher teaches. Stored in public.teacher_classes. */

const LABEL = /^(10|12)-[A-Z0-9]{1,3}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function handleAdminTeacherClasses(req: BackendRequest): Promise<BackendResponse> {
  try {
    await requireAdminAccess(req);
    if (!backendSupabaseConfigured) throw new HttpError(503, "Backend database is not configured.");
    const db = getSupabaseAdmin();
    const method = req.method.toUpperCase();

    if (method === "GET") {
      const teacherId = req.query?.teacherId ?? "";
      if (!UUID.test(teacherId)) throw new HttpError(400, "A valid teacher id is required.");
      const [assignedRes, studentsRes] = await Promise.all([
        db.from("teacher_classes").select("class_label").eq("teacher_id", teacherId),
        db.from("profiles").select("class_level, section").eq("role", "student").eq("is_suspended", false).limit(5000),
      ]);
      if (assignedRes.error) throw new HttpError(500, `Could not read assignments: ${assignedRes.error.message}`);
      if (studentsRes.error) throw new HttpError(500, `Could not read classes: ${studentsRes.error.message}`);
      const available = new Set<string>();
      for (const s of studentsRes.data ?? []) {
        const sec = String(s.section ?? "A").trim().toUpperCase() || "A";
        available.add(`${s.class_level === 12 ? 12 : 10}-${sec}`);
      }
      const assigned = (assignedRes.data ?? []).map((r) => String(r.class_label));
      assigned.forEach((a) => available.add(a));
      return ok({
        assigned,
        available: [...available].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
      });
    }

    if (method === "PUT") {
      const body = (req.body ?? {}) as { teacherId?: string; classes?: unknown };
      const teacherId = String(body.teacherId ?? "");
      if (!UUID.test(teacherId)) throw new HttpError(400, "A valid teacher id is required.");
      if (!Array.isArray(body.classes)) throw new HttpError(400, "classes must be a list.");
      const labels = [...new Set(body.classes.map((c) => String(c).trim().toUpperCase()))];
      if (labels.some((l) => !LABEL.test(l))) throw new HttpError(400, "Classes look like 10-A or 12-C.");

      const { data: teacher, error: tErr } = await db.from("profiles").select("role").eq("id", teacherId).maybeSingle();
      if (tErr) throw new HttpError(500, tErr.message);
      if (teacher?.role !== "teacher") throw new HttpError(400, "That user is not a teacher.");

      const del = await db.from("teacher_classes").delete().eq("teacher_id", teacherId);
      if (del.error) throw new HttpError(500, `Could not save: ${del.error.message}`);
      if (labels.length) {
        const ins = await db
          .from("teacher_classes")
          .insert(labels.map((class_label) => ({ teacher_id: teacherId, class_label })));
        if (ins.error) throw new HttpError(500, `Could not save: ${ins.error.message}`);
      }
      return ok({ ok: true, assigned: labels });
    }

    return fail(405, "Method not allowed.");
  } catch (err) {
    return toResponse(err);
  }
}
