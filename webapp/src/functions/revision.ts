import { recordStudyActivity } from "../services/activityService";
import { hasAdminSession } from "../config/adminKey";
import {
  bearerToken,
  HttpError,
  isDevShortcutAllowed,
  supabaseIsConfigured,
  verifyStudentToken,
} from "../config/supabaseAdmin";
import { asObject, fail, ok, okPublicRead, toResponse, type BackendRequest, type BackendResponse } from "./http";
import { RevisionService, verifyStreamQuery } from "../services/revisionService";

/** Literal tokens the local 009 demo session sends as its bearer token. */
const DEMO_TOKENS = ["admin", "009", "dev-admin-009", "admin-key"];

export async function requireTeacherOrAdminForRevision(req: BackendRequest): Promise<{ userId: string }> {
  if (hasAdminSession(req.headers["cookie"])) {
    return { userId: "admin-key" };
  }
  const token = bearerToken(req.headers["authorization"]);
  if (token && isDevShortcutAllowed() && (DEMO_TOKENS.includes(token) || token === "teacher")) {
    return { userId: token === "teacher" ? "teacher" : "admin" };
  }
  if (token && supabaseIsConfigured) {
    const user = await verifyStudentToken(token);
    if (user.role !== "teacher" && user.role !== "admin") {
      throw new HttpError(403, "Only teachers and admins can upload or manage revision sheets.");
    }
    return { userId: user.userId };
  }
  // Fail closed: never hand out the local teacher identity just because the DB is missing.
  if (!supabaseIsConfigured) {
    throw new HttpError(503, "Backend database is not configured.");
  }
  throw new HttpError(401, "Sign in as a teacher or admin to upload revision sheets.");
}

/**
 * Opening a revision sheet needs a signed-in user or a valid server-signed stream token.
 * The bucket is private, so the only way to read a PDF is a storage/stream link minted here;
 * anonymous callers must not get one.
 */
export async function requireRevisionViewer(req: BackendRequest): Promise<{ userId: string }> {
  if (hasAdminSession(req.headers["cookie"])) {
    return { userId: "admin-key" };
  }
  if (verifyStreamQuery(req.query)) {
    return { userId: "signed-stream" };
  }
  const token = bearerToken(req.headers["authorization"]);
  if (
    isDevShortcutAllowed() &&
    token &&
    (DEMO_TOKENS.includes(token) || token === "teacher")
  ) {
    return { userId: token === "teacher" ? "teacher" : "admin" };
  }
  if (token && supabaseIsConfigured) {
    const user = await verifyStudentToken(token);
    return { userId: user.userId };
  }
  // Fully offline local mode (no Supabase) still serves the teacher's local PDFs.
  if (!supabaseIsConfigured && isDevShortcutAllowed()) {
    return { userId: "local" };
  }
  if (!supabaseIsConfigured) {
    throw new HttpError(503, "Backend database is not configured.");
  }
  throw new HttpError(401, "Sign in to open revision sheets.");
}

/**
 * GET / POST / DELETE /api/revision
 * GET lists uploaded revision sheets.
 * POST uploads a new revision sheet PDF into Supabase Storage bucket REVISION_SHEETS.
 * DELETE removes a teacher-uploaded revision sheet.
 */
export async function handleRevisionSheets(req: BackendRequest): Promise<BackendResponse> {
  try {
    if (req.method === "GET") {
      const rawClass = req.query?.classLevel ? Number(req.query.classLevel) : undefined;
      const classLevel = rawClass === 10 || rawClass === 12 ? rawClass : undefined;
      const subjectId = req.query?.subjectId?.trim() || undefined;
      const subjectSlug = req.query?.subjectSlug?.trim() || undefined;
      const chapterSlug = req.query?.chapterSlug?.trim() || undefined;

      const sheets = await RevisionService.listRevisionSheets({
        classLevel,
        subjectId,
        subjectSlug,
        chapterSlug,
      });
      return okPublicRead({ sheets });
    }

    if (req.method === "POST") {
      const { userId } = await requireTeacherOrAdminForRevision(req);
      const body = asObject(req.body);
      const sheet = await RevisionService.uploadRevisionSheet({
        title: typeof body.title === "string" ? body.title : "",
        classLevel: Number(body.classLevel) === 12 ? 12 : 10,
        subjectId: typeof body.subjectId === "string" ? body.subjectId : "",
        subjectName: typeof body.subjectName === "string" ? body.subjectName : undefined,
        subjectSlug: typeof body.subjectSlug === "string" ? body.subjectSlug : undefined,
        chapterSlug: typeof body.chapterSlug === "string" ? body.chapterSlug : "",
        chapterName: typeof body.chapterName === "string" ? body.chapterName : undefined,
        fileName: typeof body.fileName === "string" ? body.fileName : undefined,
        fileBase64: typeof body.fileBase64 === "string" ? body.fileBase64 : undefined,
        storagePath: typeof body.storagePath === "string" ? body.storagePath : undefined,
        uploadedBy: userId,
      });
      return ok({ sheet }, 201);
    }

    if (req.method === "DELETE") {
      await requireTeacherOrAdminForRevision(req);
      const body = asObject(req.body);
      const id = String(req.query?.id || body.id || "").trim();
      if (!id) return fail(400, "Revision sheet ID is required.");
      await RevisionService.deleteRevisionSheet(id);
      return ok({ ok: true });
    }

    return fail(405, "Method not allowed.");
  } catch (err) {
    return toResponse(err);
  }
}

/** POST /api/revision/view: generates a signed Supabase storage URL (or local fallback) for revision sheets. */
export async function handleRevisionView(req: BackendRequest): Promise<BackendResponse> {
  try {
    if (req.method !== "POST") return fail(405, "Method not allowed.");
    const viewer = await requireRevisionViewer(req);
    const token = bearerToken(req.headers["authorization"]);
    const body = asObject(req.body);

    const id = typeof body.id === "string" ? body.id : "";
    const chapterSlug = typeof body.chapterSlug === "string" ? body.chapterSlug : "";
    const classLevel = typeof body.classLevel === "number" ? body.classLevel : Number(body.classLevel || 10);
    const subjectSlug = typeof body.subjectSlug === "string" ? body.subjectSlug : "";
    const storagePath = typeof body.storagePath === "string" ? body.storagePath : "";
    const pdfUrl = typeof body.pdfUrl === "string" ? body.pdfUrl : "";

    const result = await RevisionService.getSignedRevisionPdfUrl({
      id,
      chapterSlug,
      classLevel,
      subjectSlug,
      storagePath,
      pdfUrl,
      userJwtToken: token ?? undefined,
    });

    await recordStudyActivity(viewer.userId, "revision", id || `${classLevel}:${subjectSlug}:${chapterSlug}`);
    return ok(result);
  } catch (err) {
    return toResponse(err);
  }
}

/** GET /api/revision/pdf: redirects directly to the signed Supabase Storage URL or returns JSON. */
export async function handleRevisionPdf(req: BackendRequest): Promise<BackendResponse> {
  try {
    if (req.method !== "GET" && req.method !== "POST") return fail(405, "Method not allowed.");
    await requireRevisionViewer(req);
    const token = bearerToken(req.headers["authorization"]);
    const query = req.query ?? {};
    const body = asObject(req.body);

    const id = String(query.id || body.id || "");
    const chapterSlug = String(query.chapter || body.chapterSlug || "");
    const classLevel = Number(query.class || body.classLevel || 10);
    const subjectSlug = String(query.subject || body.subjectSlug || "");
    const storagePath = String(query.path || body.storagePath || "");
    const pdfUrl = String(query.pdfUrl || body.pdfUrl || "");

    const result = await RevisionService.getSignedRevisionPdfUrl({
      id,
      chapterSlug,
      classLevel,
      subjectSlug,
      storagePath,
      pdfUrl,
      userJwtToken: token ?? undefined,
    });

    return ok(result);
  } catch (err) {
    return toResponse(err);
  }
}
