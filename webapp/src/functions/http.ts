import { bearerToken, HttpError, verifyStudentToken, type VerifiedUser } from "../config/supabaseAdmin";

/** Framework-free request/response shapes so handlers can be called from Next.js routes or tests. */
export type BackendRequest = {
  method: string;
  /** Header names must be lower-case. */
  headers: Record<string, string | undefined>;
  query?: Record<string, string | undefined>;
  body?: unknown;
};
export type BackendResponse = {
  status: number;
  body: unknown;
  cacheControl?: string;
  headers?: Record<string, string>;
};

export const PRIVATE_READ_CACHE_CONTROL =
  "private, max-age=15, stale-while-revalidate=60";

export const PUBLIC_SHARED_CACHE_CONTROL =
  "public, s-maxage=60, stale-while-revalidate=300";

export const ok = (
  body: unknown,
  status = 200,
  cacheControl?: string,
  headers?: Record<string, string>
): BackendResponse => ({
  status,
  body,
  ...(cacheControl ? { cacheControl } : {}),
  ...(headers ? { headers } : {}),
});

/** Attaches `Cache-Control: private, max-age=15, stale-while-revalidate=60` for user-specific read endpoints. */
export const okPrivateRead = (
  body: unknown,
  status = 200,
  headers?: Record<string, string>
): BackendResponse =>
  ok(body, status, PRIVATE_READ_CACHE_CONTROL, {
    "Cache-Control": PRIVATE_READ_CACHE_CONTROL,
    ...(headers ?? {}),
  });

/** Attaches `Cache-Control: public, s-maxage=60, stale-while-revalidate=300` for shared read-heavy endpoints. */
export const okPublicRead = (
  body: unknown,
  status = 200,
  headers?: Record<string, string>
): BackendResponse =>
  ok(body, status, PUBLIC_SHARED_CACHE_CONTROL, {
    "Cache-Control": PUBLIC_SHARED_CACHE_CONTROL,
    ...(headers ?? {}),
  });

export const withCacheControl = (
  res: BackendResponse,
  mode: "private" | "public"
): BackendResponse => {
  const value =
    mode === "public" ? PUBLIC_SHARED_CACHE_CONTROL : PRIVATE_READ_CACHE_CONTROL;
  return {
    ...res,
    cacheControl: value,
    headers: {
      ...(res.headers ?? {}),
      "Cache-Control": value,
    },
  };
};

export const fail = (status: number, error: string): BackendResponse => ({
  status,
  body: { error },
  cacheControl: "no-store",
});

export function authenticate(req: BackendRequest): Promise<VerifiedUser> {
  return verifyStudentToken(bearerToken(req.headers["authorization"]));
}

export function asObject(body: unknown): Record<string, unknown> {
  return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : {};
}

/** Turns anything thrown into a response; unexpected errors are logged, not leaked. */
export function toResponse(err: unknown): BackendResponse {
  if (err instanceof HttpError) return fail(err.status, err.message);
  console.error(err);
  return fail(500, "Something went wrong. Please try again.");
}
