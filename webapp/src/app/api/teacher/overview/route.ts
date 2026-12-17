import { handleTeacherOverview } from "@/functions/teacherOverview";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return toNextResponse(await handleTeacherOverview(await toBackendRequest(req)), req);
}
