import { NextResponse } from "next/server";
import { getServerSyncStatus, runServerCacheSync, startServerSyncDaemon } from "@/lib/serverWarmup";
import { toBackendRequest } from "@/lib/nextAdapter";
import { requireAdminAccess } from "@/functions/adminUsers";
import { HttpError } from "@/config/supabaseAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };

/** Cache internals are admin-only; they expose data shapes and hit/miss behaviour. */
async function authorize(req: Request) {
  try {
    await requireAdminAccess(await toBackendRequest(req));
    return null;
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 401;
    const message = err instanceof HttpError ? err.message : "Admin access is required.";
    return NextResponse.json({ error: message }, { status, headers: noStore });
  }
}

/**
 * GET /api/cache/status: Returns server-side cache metrics and background sync status.
 * POST /api/cache/status: Triggers an immediate server-side cache sync with the database.
 */
export async function GET(req: Request) {
  const denied = await authorize(req);
  if (denied) return denied;
  startServerSyncDaemon();
  return NextResponse.json(
    {
      ok: true,
      ...getServerSyncStatus(),
    },
    { headers: noStore }
  );
}

export async function POST(req: Request) {
  const denied = await authorize(req);
  if (denied) return denied;
  startServerSyncDaemon();
  const syncResult = await runServerCacheSync(true);
  return NextResponse.json(
    {
      ...syncResult,
      ...getServerSyncStatus(),
    },
    { headers: noStore }
  );
}
