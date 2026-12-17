import { handleResultById } from "@/functions/mocks";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  const { attemptId } = await context.params;
  return toNextResponse(await handleResultById(await toBackendRequest(req), attemptId), req);
}
