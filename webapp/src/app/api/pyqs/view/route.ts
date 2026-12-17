import { handlePaperView } from "@/functions/pyqs";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  return toNextResponse(await handlePaperView(await toBackendRequest(req)), req);
}
