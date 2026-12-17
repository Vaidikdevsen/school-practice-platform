import { recordStudyActivity } from "../services/activityService";
import { bearerToken, verifyStudentToken } from "../config/supabaseAdmin";
import { HttpError } from "../config/supabaseAdmin";
import { listPapers, PyqService } from "../services/pyqService";
import { asObject, fail, ok, okPublicRead, toResponse, type BackendRequest, type BackendResponse } from "./http";

/** GET /api/pyqs: the list of papers. Storage keys stay server-side; open a paper by id. */
export async function handlePapers(req: BackendRequest): Promise<BackendResponse> {
  try {
    if (req.method !== "GET") return fail(405, "Method not allowed.");
    const papers = (await listPapers()).map(({ storagePath, ...paper }) => paper);
    return okPublicRead({ papers });
  } catch (err) {
    return toResponse(err);
  }
}

/** POST /api/pyqs/view with { paperId }: a short-lived link to open one paper. Needs a signed-in student. */
export async function handlePaperView(req: BackendRequest): Promise<BackendResponse> {
  try {
    if (req.method !== "POST") return fail(405, "Method not allowed.");
    const token = bearerToken(req.headers["authorization"]);
    if (!token) throw new HttpError(401, "Sign in to open papers.");
    const { paperId } = asObject(req.body);
    if (typeof paperId !== "string" || paperId === "") return fail(400, "Paper ID is required.");
    const signed = await PyqService.getSignedPaperUrl(token, paperId);
    const viewer = await verifyStudentToken(token);
    await recordStudyActivity(viewer.userId, "paper", paperId);
    return ok(signed);
  } catch (err) {
    return toResponse(err);
  }
}
