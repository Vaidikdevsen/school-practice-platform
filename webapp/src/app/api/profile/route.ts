import { handleProfile } from "@/functions/profile";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return toNextResponse(await handleProfile(await toBackendRequest(req)), req);
}

export async function PATCH(req: Request) {
  return toNextResponse(await handleProfile(await toBackendRequest(req)), req);
}

export async function POST(req: Request) {
  return toNextResponse(await handleProfile(await toBackendRequest(req)), req);
}
