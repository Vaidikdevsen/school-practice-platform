import { handleMocks } from "@/functions/mocks";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return toNextResponse(await handleMocks(await toBackendRequest(req)), req);
}

export async function POST(req: Request) {
  return toNextResponse(await handleMocks(await toBackendRequest(req)), req);
}
