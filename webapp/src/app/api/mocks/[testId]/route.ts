import { handleMockById } from "@/functions/mocks";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  context: { params: Promise<{ testId: string }> }
) {
  const { testId } = await context.params;
  return toNextResponse(await handleMockById(await toBackendRequest(req), testId), req);
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ testId: string }> }
) {
  const { testId } = await context.params;
  return toNextResponse(await handleMockById(await toBackendRequest(req), testId), req);
}
