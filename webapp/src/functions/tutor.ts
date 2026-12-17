import { validateAttachment } from "../services/aiFiles";
import { hasAdminSession } from "../config/adminKey";
import { backendSupabaseConfigured, bearerToken, verifyStudentToken } from "../config/supabaseAdmin";
import {
  answerQuestion,
  clearHistory,
  loadHistory,
  parseClassLevel,
  starters,
  validateQuestion,
  TutorService,
  type TutorUserRole,
} from "../services/tutorService";
import {
  asObject,
  authenticate,
  fail,
  ok,
  toResponse,
  type BackendRequest,
  type BackendResponse,
} from "./http";

export function resolveEffectiveRole(
  verifiedRole: "student" | "teacher" | "admin" | null,
  requestedRole?: TutorUserRole
): TutorUserRole {
  if (verifiedRole === "student") return "student";
  if (verifiedRole === "teacher") return "teacher";
  if (verifiedRole === "admin") return requestedRole ?? "admin";
  return requestedRole === "admin" ? "student" : requestedRole ?? "student";
}

/**
 * /api/tutor.
 * GET returns chat history and starter questions.
 * POST asks the AI Tutor (Gemini API with fallback to syllabus & website matcher).
 * DELETE clears the session chat history.
 */
export async function handleTutor(req: BackendRequest): Promise<BackendResponse> {
  try {
    switch (req.method) {
      case "GET": {
        const classLevel = parseClassLevel(req.query?.classLevel);
        const requestedRole: TutorUserRole | undefined =
          req.query?.role === "teacher"
            ? "teacher"
            : req.query?.role === "student"
            ? "student"
            : req.query?.role === "admin"
            ? "admin"
            : undefined;
        const token = bearerToken(req.headers["authorization"]);
        let messages: Awaited<ReturnType<typeof loadHistory>> = [];
        let verifiedRole: "student" | "teacher" | "admin" | null = null;

        if (hasAdminSession(req.headers["cookie"])) {
          verifiedRole = "admin";
          messages = await loadHistory("admin-key");
        } else if (token) {
          try {
            const user = await verifyStudentToken(token);
            verifiedRole = user.role;
            messages = await loadHistory(user.userId);
          } catch {
            messages = [];
          }
        }

        const effectiveRole = resolveEffectiveRole(verifiedRole, requestedRole);
        return ok({ messages, starters: starters(classLevel, effectiveRole) });
      }

      case "POST": {
        // Signed-in users only in production. Offline/local demo mode keeps the
        // in-memory demo user so the app still works without Supabase configured.
        let userId: string;
        let verifiedRole: "student" | "teacher" | "admin" | null = null;

        if (hasAdminSession(req.headers["cookie"])) {
          userId = "admin-key";
          verifiedRole = "admin";
        } else {
          try {
            const user = await authenticate(req);
            userId = user.userId;
            verifiedRole = user.role;
          } catch (err) {
            if (process.env.NODE_ENV === "production" && backendSupabaseConfigured) throw err;
            userId = "demo-user";
          }
        }

        const parsed = validateQuestion(asObject(req.body));
        if (!parsed.ok) return fail(400, parsed.error);

        const effectiveRole = resolveEffectiveRole(verifiedRole, parsed.role);
        const rawFile = asObject(req.body).attachment;
        const attachment = rawFile ? validateAttachment(rawFile) : undefined;
        return ok(await answerQuestion(userId, { ...parsed, role: effectiveRole, attachment }));
      }

      case "DELETE": {
        if (hasAdminSession(req.headers["cookie"])) {
          await clearHistory("admin-key");
          return ok({ ok: true });
        }
        const user = await authenticate(req);
        await clearHistory(user.userId);
        return ok({ ok: true });
      }

      default:
        return fail(405, "Method not allowed.");
    }
  } catch (err) {
    return toResponse(err);
  }
}

/** Legacy / helper export for direct function calls */
export async function handleTutorRequest(
  method: string,
  authHeader: string | null,
  payload?: Record<string, any>
): Promise<{ status: number; body: any }> {
  const req: BackendRequest = {
    method,
    headers: { authorization: authHeader ?? undefined },
    body: payload,
  };
  const res = await handleTutor(req);
  return { status: res.status, body: res.body };
}
