import { NextResponse } from "next/server";
import {
  LOGIN_COOKIE,
  LOGIN_MAX_AGE_SECONDS,
  loginCookieValue,
  signLoginToken,
  verifyLoginToken,
} from "@/config/loginCookie";
import { bearerToken, HttpError, verifyStudentToken } from "@/config/supabaseAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge,
});

/** Is this device still inside its 3 day sign-in window for this user? (`?uid=` is the signed-in user's id.) */
export async function GET(req: Request) {
  const uid = new URL(req.url).searchParams.get("uid") ?? "";
  const owner = verifyLoginToken(loginCookieValue(req.headers.get("cookie")));
  return NextResponse.json({ valid: Boolean(owner && uid && owner === uid) }, { headers: noStore });
}

/** Called right after a successful sign-in. Needs the user's own access token, so a stranger cannot mint a cookie. */
export async function POST(req: Request) {
  try {
    const user = await verifyStudentToken(bearerToken(req.headers.get("authorization")));
    if (!UUID.test(user.userId)) {
      return NextResponse.json({ error: "Not a real account." }, { status: 400, headers: noStore });
    }
    const res = NextResponse.json({ ok: true, days: 3 }, { headers: noStore });
    res.cookies.set(LOGIN_COOKIE, signLoginToken(user.userId), cookieOptions(LOGIN_MAX_AGE_SECONDS));
    return res;
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    return NextResponse.json({ error: status === 500 ? "Could not remember this sign-in." : "Sign in first." }, { status, headers: noStore });
  }
}

/** Sign out: forget this device. */
export async function DELETE() {
  const res = NextResponse.json({ ok: true }, { headers: noStore });
  res.cookies.set(LOGIN_COOKIE, "", cookieOptions(0));
  return res;
}
