import { handlePapers } from "@/functions/pyqs";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return toNextResponse(await handlePapers(await toBackendRequest(req)), req);
}
