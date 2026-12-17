import { HttpError } from "../config/supabaseAdmin";
import { createDoubt, deleteDoubt, discardDoubt, listDoubts, resolveDoubt, validateAnswer, validateDoubtInput } from "../services/doubtService";
import { handleAdminDoubts } from "./adminDoubts";
import { asObject, authenticate, fail, ok, okPrivateRead, toResponse, type BackendRequest, type BackendResponse } from "./http";

/** /api/doubts. GET, POST and DELETE are for the signed-in student; PATCH is for admins/teachers. */
export async function handleDoubts(req: BackendRequest): Promise<BackendResponse> {
  try {
    const user = await authenticate(req);
    const body = asObject(req.body);

    switch (req.method) {
      case "GET":
        if (req.query?.all === "true" || req.query?.scope === "all") {
          return handleAdminDoubts(req);
        }
        return okPrivateRead({ doubts: await listDoubts(user.userId, user.role) });
      case "POST": {
        const parsed = validateDoubtInput(body);
        if (!parsed.ok) return fail(400, parsed.error);
        return ok({ doubts: await createDoubt(user.userId, parsed.value, user.role) }, 201);
      }
      case "DELETE":
        return ok({ doubts: await deleteDoubt(user.userId, body.id, user.role) });
      case "PATCH": {
        if (user.role !== "admin" && user.role !== "teacher") {
          throw new HttpError(403, "Teacher or Admin access is required.");
        }
        if (body.action === "discard" || body.status === "discarded") {
          const reason = typeof body.reason === "string" ? body.reason : undefined;
          return ok({ doubt: await discardDoubt(user.userId, body.id, reason) });
        }
        const answer = validateAnswer(body.answer);
        if (!answer.ok) return fail(400, answer.error);
        return ok({ doubt: await resolveDoubt(user.userId, body.id, answer.value) });
      }
      default:
        return fail(405, "Method not allowed.");
    }
  } catch (err) {
    return toResponse(err);
  }
}
