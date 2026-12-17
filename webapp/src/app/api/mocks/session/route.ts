import { handleMockSession } from "@/functions/mockSession";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  return toNextResponse(await handleMockSession(await toBackendRequest(req)), req);
}
