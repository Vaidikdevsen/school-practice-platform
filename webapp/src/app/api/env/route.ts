import { NextResponse } from "next/server";
import { getPublicRuntimeEnv } from "@/config/rootEnv";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/*
 * Hands the browser the two values it needs to reach Supabase: the project address and the public "anon" key.
 * Both are meant to be public (row-level security protects the data). NOTHING secret may ever be added to
 * getPublicRuntimeEnv(): the service-role key, admin key, AI key and database password stay on the server.
 *
 * Only this site's own pages may load it. Browsers label a script request with Sec-Fetch-Site, so a page on another
 * website cannot pull it in. This is a courtesy, not a lock: someone can still copy the value by hand.
 */
export function GET(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    return new NextResponse("Forbidden", { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  const publicEnv = getPublicRuntimeEnv();
  const body = `window.__BOARDPREP_ENV__=${JSON.stringify(publicEnv)};`;
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
