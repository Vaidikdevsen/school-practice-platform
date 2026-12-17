import { handleLeaderboard } from "@/functions/leaderboard";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return toNextResponse(await handleLeaderboard(await toBackendRequest(req)), req);
}
