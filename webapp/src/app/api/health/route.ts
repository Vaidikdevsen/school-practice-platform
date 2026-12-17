import { NextResponse } from "next/server";
import { startServerSyncDaemon } from "@/lib/serverWarmup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  startServerSyncDaemon();
  return NextResponse.json({ ok: true, service: "boardprep-unified" });
}
