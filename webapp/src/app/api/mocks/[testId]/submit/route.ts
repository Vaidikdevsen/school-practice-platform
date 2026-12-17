import { handleMockSubmit } from "@/functions/mocks";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  context: { params: Promise<{ testId: string }> }
) {
  const { testId } = await context.params;
  return toNextResponse(await handleMockSubmit(await toBackendRequest(req), testId), req);
}
