import { handleAdminDoubts } from "@/functions/adminDoubts";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return toNextResponse(await handleAdminDoubts(await toBackendRequest(req)), req);
}

export async function PATCH(req: Request) {
  return toNextResponse(await handleAdminDoubts(await toBackendRequest(req)), req);
}

export async function PUT(req: Request) {
  return toNextResponse(await handleAdminDoubts(await toBackendRequest(req)), req);
}

export async function DELETE(req: Request) {
  return toNextResponse(await handleAdminDoubts(await toBackendRequest(req)), req);
}
