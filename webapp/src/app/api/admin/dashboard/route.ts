import { handleAdminDashboard } from "@/functions/adminDashboard";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return toNextResponse(await handleAdminDashboard(await toBackendRequest(req)), req);
}
