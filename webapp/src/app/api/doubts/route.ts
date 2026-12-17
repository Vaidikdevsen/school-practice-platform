import { handleDoubts } from "@/functions/doubts";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return toNextResponse(await handleDoubts(await toBackendRequest(req)), req);
}

export async function POST(req: Request) {
  return toNextResponse(await handleDoubts(await toBackendRequest(req)), req);
}

export async function DELETE(req: Request) {
  return toNextResponse(await handleDoubts(await toBackendRequest(req)), req);
}

export async function PATCH(req: Request) {
  return toNextResponse(await handleDoubts(await toBackendRequest(req)), req);
}

