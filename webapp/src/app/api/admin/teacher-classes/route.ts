import { handleAdminTeacherClasses } from "@/functions/adminTeacherClasses";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handle(req: Request) {
  return toNextResponse(await handleAdminTeacherClasses(await toBackendRequest(req)), req);
}
export const GET = handle;
export const PUT = handle;
