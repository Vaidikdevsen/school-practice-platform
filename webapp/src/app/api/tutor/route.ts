import { NextResponse } from "next/server";
import { handleTutor } from "@/functions/tutor";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return toNextResponse(await handleTutor(await toBackendRequest(req)), req);
}

// One photo or PDF of up to 4 MB is about 5.4 MB once encoded.
const MAX_BODY_BYTES = 6 * 1024 * 1024;

export async function POST(req: Request) {
  if (Number(req.headers.get("content-length") ?? "0") > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "That file is too big. Keep it under 4 MB." }, { status: 413 });
  }
  return toNextResponse(await handleTutor(await toBackendRequest(req)), req);
}

export async function DELETE(req: Request) {
  return toNextResponse(await handleTutor(await toBackendRequest(req)), req);
}

