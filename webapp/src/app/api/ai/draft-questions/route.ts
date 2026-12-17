import { NextResponse } from "next/server";
import { handleAiDraftQuestions } from "@/functions/aiDraft";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// 3 files of up to 4 MB become about 16 MB of text once encoded, so refuse anything larger before reading it.
const MAX_BODY_BYTES = 17 * 1024 * 1024;

export async function POST(req: Request) {
  const length = Number(req.headers.get("content-length") ?? "0");
  if (length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Those files are too big. Use up to 3 files of 4 MB each." }, { status: 413 });
  }
  return toNextResponse(await handleAiDraftQuestions(await toBackendRequest(req)), req);
}
