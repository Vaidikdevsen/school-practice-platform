import { handleTeacherStudents } from "@/functions/suspension";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return toNextResponse(await handleTeacherStudents(await toBackendRequest(req)), req);
}
