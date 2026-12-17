import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE,
  adminAttemptAllowed,
  adminKeyConfigured,
  checkAdminKey,
  clearAdminFailures,
  hasAdminSession,
  recordAdminFailure,
  signAdminToken,
} from "@/config/adminKey";
import { isDevShortcutAllowed } from "@/config/supabaseAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };

/**
 * Best-effort client address for rate limiting.
 *
 * `X-Forwarded-For` is client-controlled unless a trusted proxy overwrites it, so this is
 * only a hint. The per-address limit is paired with a global limit in adminKey.ts so an
 * attacker cannot bypass brute-force protection by rotating a spoofed header.
 */
const clientIp = (req: Request) => {
  const realIp = (req.headers.get("x-real-ip") ?? "").trim();
  const forwarded = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
  const candidate = realIp || forwarded;
  if (!candidate) return "unknown";
  // Strip a bracketed IPv6 wrapper and an IPv4 port ("1.2.3.4:5678"), then reject non-IP values.
  const unbracketed = candidate.replace(/^\[|\]$/g, "").slice(0, 64);
  const cleaned = /^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(unbracketed)
    ? unbracketed.replace(/:\d+$/, "")
    : unbracketed;
  return /^[0-9a-fA-F:.]{3,64}$/.test(cleaned) ? cleaned : "unknown";
};

/** Is there a valid admin-key session? Used to keep the signed-in screen honest. */
export async function GET(req: Request) {
  return NextResponse.json(
    { admin: hasAdminSession(req.headers.get("cookie")) },
    { headers: noStore }
  );
}

/** Checks the admin key and, if it is right, starts an 8 hour admin session (an HttpOnly cookie the browser cannot read). */
export async function POST(req: Request) {
  const ip = clientIp(req);
  if (!adminAttemptAllowed(ip)) {
    return NextResponse.json({ error: "Too many wrong tries. Wait 15 minutes." }, { status: 429, headers: noStore });
  }
  const body = (await req.json().catch(() => ({}))) as {
    key?: unknown;
    demo?: unknown;
    demoRole?: unknown;
  };

  // The 009 / 003 demo admin login is decided at run time by the server, never by a value baked
  // into the build. A deployment without BOARDPREP_DEMO_LOGIN gets a clean refusal.
  if (body.demo === true) {
    if (!isDevShortcutAllowed()) {
      return NextResponse.json(
        { error: "Demo sign-in is disabled on this server." },
        { status: 403, headers: noStore }
      );
    }
    const { token, maxAgeSeconds } = signAdminToken();
    const res = NextResponse.json({ ok: true, demo: true }, { headers: noStore });
    res.cookies.set(ADMIN_COOKIE, token, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: maxAgeSeconds,
    });
    return res;
  }

  // The 001 / 002 demo student and teacher logins work the same way: the server is the one
  // that decides, at run time, whether this shortcut exists at all. No cookie is set here —
  // the browser just gets a yes/no, and (if yes) signs itself into a local, fake test account
  // that sends a fixed "student" / "teacher" bearer token the backend already treats as a dev
  // shortcut. A deployment without BOARDPREP_DEMO_LOGIN rejects both codes outright.
  if (body.demoRole === "student" || body.demoRole === "teacher") {
    if (!isDevShortcutAllowed()) {
      return NextResponse.json(
        { error: "Demo sign-in is disabled on this server." },
        { status: 403, headers: noStore }
      );
    }
    return NextResponse.json({ ok: true, demoRole: body.demoRole }, { headers: noStore });
  }

  if (!adminKeyConfigured()) {
    return NextResponse.json({ error: "The admin key is not set up on this server." }, { status: 503, headers: noStore });
  }
  if (!checkAdminKey(body.key)) {
    recordAdminFailure(ip);
    return NextResponse.json({ error: "That admin key is not right." }, { status: 401, headers: noStore });
  }
  clearAdminFailures(ip);
  const { token, maxAgeSeconds } = signAdminToken();
  const res = NextResponse.json({ ok: true }, { headers: noStore });
  res.cookies.set(ADMIN_COOKIE, token, { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: maxAgeSeconds });
  return res;
}

/** Ends the admin session. */
export async function DELETE() {
  const res = NextResponse.json({ ok: true }, { headers: noStore });
  res.cookies.set(ADMIN_COOKIE, "", {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
