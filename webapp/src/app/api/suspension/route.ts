import { handleSuspension } from "@/functions/suspension";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return toNextResponse(await handleSuspension(await toBackendRequest(req)), req);
}
export async function POST(req: Request) {
  return toNextResponse(await handleSuspension(await toBackendRequest(req)), req);
}
