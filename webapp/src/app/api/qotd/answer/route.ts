import { handleQotd } from "@/functions/qotd";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const backendReq = await toBackendRequest(req);
  backendReq.query = { ...backendReq.query, action: "answer" };
  return toNextResponse(await handleQotd(backendReq), req);
}
