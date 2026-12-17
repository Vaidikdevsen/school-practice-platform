import { handleRevisionView } from "@/functions/revision";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  return toNextResponse(await handleRevisionView(await toBackendRequest(req)), req);
}
