import { handleStudyTime } from "@/functions/studyTime";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  return toNextResponse(await handleStudyTime(await toBackendRequest(req)), req);
}
