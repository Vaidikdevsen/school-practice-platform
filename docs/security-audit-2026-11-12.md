# Security audit & bug report — BoardPrep

**Date:** 2026-11-12
**Repository:** school-practice-platform
**Branch with fixes:** `critical-vulnerabilites-fix` (critical + high) and `medium-low-vulnerabilities-fix` (medium/low)
**Scope:** backend API (`backend/`), frontend (`frontend/`), database migrations/policies (`database/`), service worker and client caching.

> **Note (paths):** this audit was written before the two apps were merged. Every `backend/src/…` and `frontend/src/…` path below now lives at the same relative path under `webapp/src/…`; `backend/.env.local` and `frontend/.env.local` are now the single `webapp/.env.local`. The findings and fixes are otherwise unchanged.

> **Out of scope by request:** the demo/admin `009` login (`NEXT_PUBLIC_DEV_LOGIN` / the `009`, `admin`, `teacher` shortcut tokens) is intentional for testing and was **not changed**. Everything below is reported as-is; findings marked ✅ are fixed (critical/high on `critical-vulnerabilites-fix`, medium/low on `medium-low-vulnerabilities-fix`).

---

## 1. Executive summary

Four critical vulnerabilities were confirmed and fixed on this branch:

| ID | Vulnerability | Severity | Status |
|----|---------------|----------|--------|
| C1 | Path traversal / arbitrary file read in revision PDF streaming | Critical | ✅ Fixed |
| C2 | Arbitrary file write via client-controlled revision `storagePath` | Critical | ✅ Fixed |
| C3 | `x-dev-role` header accepted as authentication | Critical | ✅ Fixed |
| C5 | Signup role escalation through `raw_user_meta_data.role` | Critical | ✅ Fixed |
| C4 | Demo/admin `009` login enabled by launchers | Critical (by design) | ⚠️ Intentionally left alone |

The remaining High/Medium/Low findings, functional bugs and general hardening suggestions are listed in sections 3–7. High and Medium/Low findings are fixed on their respective branches; functional bugs remain recommendations.

---

## 2. Critical vulnerabilities — detail

### C1 — Path traversal / arbitrary file read in revision PDF streaming ✅ Fixed

**Where**
- `backend/src/app/api/revision/pdf/route.ts` (`?stream=1` branch)
- `backend/src/services/revisionService.ts` → `getLocalUploadedPdfBuffer()` / `getCandidatePaths()`

**What was wrong**
The `path` (and related `chapter`, `subject`) query parameters were joined directly onto `CUSTOM_PDF_DIR` with `path.join(...)`, then read with `fs.readFileSync`. Nothing checked that the resolved path stayed inside `.data/revision-pdfs`.

**Exploit**
```
GET /api/revision/pdf?stream=1&path=../../.env.local
```
Because the file had to exist and be readable, an attacker could walk up from
`backend/.data/revision-pdfs/` and read, for example:
- `backend/.env.local` → `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_ACCESS_KEY`, `GEMINI_API_KEY`
- `.data/server-cache-snapshot.json` → student PII and attempts
- any other file the Node process can read.

The endpoint required **no authentication**.

**Fix**
- Added `safePdfPath()` which rejects: absolute paths, Windows drive paths, `..`, `.`, empty segments, NUL bytes and anything not ending in `.pdf`.
- `getCandidatePaths()` now maps every candidate through `safePdfPath()` and drops invalid ones.
- Reading resolves `path.resolve(CUSTOM_PDF_DIR, relative)` and rejects anything that does not start with the resolved base directory (`baseDir + path.sep`), as defence in depth.

**Verification**
```
curl 'http://localhost:4000/api/revision/pdf?stream=1&path=../../.env.local'
# must not return PDF content / secrets (404 or empty)
```

---

### C2 — Arbitrary file write via revision upload ✅ Fixed

**Where**
- `backend/src/services/revisionService.ts` → `uploadRevisionSheet()`
- Called from `POST /api/revision` (teacher/admin flow)

**What was wrong**
The client-supplied `storagePath` was used almost verbatim:
```ts
const storagePath = (input.storagePath || generated).replace(/^\/+/, "");
const localFilePath = path.join(CUSTOM_PDF_DIR, storagePath);
fs.writeFileSync(localFilePath, pdfBuffer);
```
It was also used as the Supabase Storage object key. Only the body had to start with `%PDF`.

**Exploit**
A request could write outside the PDF folder, e.g. `storagePath: "../../../src/app/route.ts"` (or any file the process can write), enabling code/config overwrite and persistence. Combined with the missing real auth (C3), an unauthenticated attacker could do this.

**Fix**
- `storagePath` supplied by the client is now validated with `safePdfPath()`; invalid paths throw `400`.
- Generated paths are also validated.
- The local write resolves against `CUSTOM_PDF_DIR` and refuses to write outside it.
- Only `.pdf` relative paths are accepted.

**Verification**
```
POST /api/revision with storagePath "../../evil.pdf"
# must return 400 Invalid storage path
```

---

### C3 — `x-dev-role` header trusted as authentication ✅ Fixed

**Where**
- `backend/src/functions/mocks.ts` → `requireTeacherOrAdmin()`, `resolveStudentOrDemoUser()`
- `backend/src/functions/revision.ts` → `requireTeacherOrAdminForRevision()`
- `frontend/src/lib/mocks.ts`, `frontend/src/lib/revisionClient.ts` (which sent the header)

**What was wrong**
Any request could send:
```
x-dev-role: admin
```
and the backend returned a teacher/admin identity (`local-teacher`) regardless of login. The condition was effectively `devRole === "teacher" || devRole === "admin"` — no environment check protected it. This allowed unauthenticated creation/deletion of mock tests and revision sheets, and chained with C2 into arbitrary file write.

**Fix**
- All `x-dev-role` handling removed from `backend/src/functions/mocks.ts` and `backend/src/functions/revision.ts`.
- Frontend no longer sends the header.
- Authorisation now comes from a real bearer token (verified role) **or** the admin session cookie. The local dev fallback (`NODE_ENV !== "production"` / missing Supabase config) remains, but cannot be triggered by a request header.

**Verification**
```
curl -H 'x-dev-role: admin' http://localhost:4000/api/mocks -X POST ...
# must return 401/403, not succeed
```

---

### C5 — Signup role escalation in `handle_new_user()` ✅ Fixed

**Where**
- `database/migrations/sync_profiles_to_auth_users.sql`
- `database/migrations/initial_schema.sql`
- New migration: `database/migrations/harden_new_user_role.sql`

**What was wrong**
The auth trigger copied the role straight from client-controlled metadata:
```sql
v_role := COALESCE(NEW.raw_user_meta_data->>'role', 'student');
```
With the public anon key, anyone can call Supabase Auth signup with:
```json
{ "data": { "role": "admin" } }
```
The trigger creates a `public.profiles` row with `role = 'admin'`, and all RLS policies trust that column (`is_admin()`), giving full admin access to the database.

**Fix**
- `handle_new_user()` now always sets `v_role := 'student'`. No metadata value can raise privileges.
- Added `harden_new_user_role.sql` so **existing** databases get the corrected function (the migration runner skips already-applied files, so editing the old file alone would not update live DBs). It re-creates the function and the `on_auth_user_created` trigger.
- Registered the new migration in `database/migrate.mjs`.
- Teachers/admins continue to be created/promoted only through the service-role backend (`backend/src/functions/adminUsers.ts`), not via self-signup.

**Verification**
1. Run `npm run migrate` (in `database/`).
2. Sign up through Supabase Auth with `data: { role: "admin" }`.
3. Confirm the new `public.profiles` row has `role = 'student'`.

---

### C4 — Demo/admin `009` login ⚠️ Intentionally not fixed

`start.sh` / `start.bat` set `NEXT_PUBLIC_DEV_LOGIN=1`; the backend then accepts literal `admin`, `009` and `teacher` tokens. This is deliberate for testing and was left untouched per your instruction.

**Operational warning:** if a public deployment is ever built/started with `NEXT_PUBLIC_DEV_LOGIN=1`, anyone can send `Authorization: Bearer admin` (or type `009`) and become admin. If the site has already been public with this flag on, rotate `ADMIN_ACCESS_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEY`, and rebuild without the flag.

---

## 3. High severity ✅ Fixed on this branch

| # | Finding | Where | Impact | Status |
|---|---------|-------|--------|--------|
| H1 | Unauthenticated signing of private storage files — client supplies `bucket`, `path` and `pdfUrl`; the service-role key signs any object | `backend/src/services/revisionService.ts` (`getSignedRevisionPdfUrlUncached`), `/api/revision/pdf`, `/api/revision/view` | Any private object in candidate buckets can be read by anyone | ✅ Fixed — client paths are sanitised, only known/DB paths are signed, buckets are allow-listed, and external `pdfUrl` redirects are rejected |
| H2 | Teachers can use full admin user management (`requireAdminAccess` also accepts `role === "teacher"`) | `backend/src/functions/adminUsers.ts` | A teacher can list users, create admins, change roles, suspend/delete accounts | ✅ Fixed — `/api/admin/*` now requires a real admin (or the admin key) |
| H3 | Profile RLS only pins `role`; `email`, `reg_no`, `class_level`, `section` are freely updatable and have no unique constraints | `database/policies/security_policies.sql`, `database/migrations/harden_profile_rls.sql` | Identity/email spoofing, duplicate accounts, class/section tampering | ✅ Fixed — `email`/`reg_no` are immutable to clients; case-insensitive unique indexes added |
| H4 | Client cache and service worker are not user-scoped; logout does not clear `localStorage`, CacheStorage or the 60 s access-token cache | `frontend/src/lib/clientCache.ts`, `frontend/src/lib/apiAuth.ts`, `frontend/src/lib/auth.ts`, `frontend/public/sw.js` | On a shared device the next student can see the previous student's data | ✅ Fixed — caches are namespaced by user, authenticated pages/API responses are not SW-cached, and sign-out clears everything |
| H5 | QOTD answer leaked by `/api/qotd/answer` (unauthenticated; returns `correctAnswer` for any answer) | `backend/src/functions/qotd.ts` | Students can fetch answers before attempting | ✅ Fixed — evaluation requires a signed-in user in production |
| H6 | AI tutor is open to anonymous users (`demo-user` fallback) | `backend/src/functions/tutor.ts` | Anyone can burn Gemini credits and pollute demo history | ✅ Fixed — production requires a signed-in user; offline demo still works |
| H7 | Draft/unpublished tests readable by ID — `getTestById` does not filter `is_published` | `backend/src/services/mockService.ts` (`getTestById`) | Anyone with a test UUID can read an unpublished test and its questions | ✅ Fixed — DB lookups now require `is_published = true` |

---

## 4. Medium / low severity ✅ Fixed on this branch

| # | Finding | Where | Fix |
|---|---------|-------|-----|
| M1 | No security headers — no CSP, HSTS, `X-Frame-Options`/`frame-ancestors`, `Referrer-Policy`, `Permissions-Policy` or `X-Content-Type-Options` | `frontend/next.config.ts` | ✅ Added a strict CSP (`default-src 'self'`, Supabase-only `connect-src`, `frame-ancestors 'none'`, `object-src 'none'`), HSTS (production), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` and COOP on every route |
| M2 | Storage policies allowed the `anon` role to read private buckets | `database/policies/revision_policies.sql`, new `database/migrations/harden_storage_policies.sql` | ✅ Read access is now `authenticated` only; a migration re-creates the policy for already-migrated databases |
| M3 | Admin login hardening — spoofable `X-Forwarded-For`, unbounded failure map, malformed cookies could throw in `decodeURIComponent` | `backend/src/app/api/admin/login/route.ts`, `backend/src/config/adminKey.ts` | ✅ IP parsing is sanitised, the failure map is pruned/capped (5,000 entries), a global cap blocks header-rotation brute force, and malformed cookies return “no session” instead of throwing |
| M4 | Unauthenticated cache control — `GET` leaked cache internals and `POST` forced a database sync | `backend/src/app/api/cache/status/route.ts` | ✅ Both methods now require admin access (admin cookie, admin key, or a verified admin token) |
| M5 | PII in plaintext — `.data/server-cache-snapshot.json` stored emails, profiles, attempts, tokens and QOTD answers | `backend/src/lib/serverCache.ts` | ✅ Sensitive keys (`auth:`, `users:`, `profile:`, `attempts:`, `results:`, `doubts:`, `tutor:`, `qotd:`, …) are never written to disk, legacy snapshots containing them are purged on load, the file is written `0600`, and `SERVER_CACHE_DISK=0` disables persistence |
| M6 | Token/role cache lag — a verified token kept its role for up to 3 minutes after demotion/suspension | `backend/src/config/supabaseAdmin.ts` | ✅ Verification cache reduced to 30 s with no stale serving; admin role/suspension changes already invalidate the `auth` tag |
| M7 | In-memory rate limits reset on restart and do not work across instances | `backend/src/config/adminKey.ts` | ⚠️ Partially mitigated — map is now bounded and a global cap stops header-rotation bypass. A multi-instance deployment still needs Redis/Upstash for shared counters |
| — | `SECURITY DEFINER` functions without `SET search_path` | `database/policies/security_policies.sql` | ✅ Fixed — `is_admin`, `is_teacher`, `is_teacher_or_admin` use `SET search_path = public, pg_temp` |
| — | Open redirect via `pdfUrl` on `/api/revision/pdf` | `backend/src/services/revisionService.ts` | ✅ Fixed — only same-origin paths are returned |
| — | Admin key sent/compared client-side | — | ✅ No issue found — the key is only posted to the backend and stored in an HttpOnly cookie |

---

## 5. Functional bugs (not fixed on this branch)

1. **Profile PATCH deletes its own cache entry** — it writes the profile cache, then invalidates tags `users`/`auth`, which removes that same entry (`backend/src/functions/profile.ts`). Class switches can read stale DB data until the async write lands.
2. **Service worker stale data after mutations** — a mutation only clears cache keys whose path starts with the mutation URL (`frontend/public/sw.js`); `/api/results`, dashboards and `/api/mocks` can stay stale for up to 30 minutes.
3. **Client cache not user-scoped and survives logout** — ✅ fixed (H4).
4. **Revision publish state not persisted** — `updateStorageContentItem` keeps unpublished revision sheets only in memory (`memoryUnpublishedIds`) and writes `subject_id = subject name` instead of the slug (`backend/src/functions/adminStorage.ts`); state is lost on restart.
5. **`getAttemptById` skips the ownership filter for non-UUID users** (`backend/src/services/mockService.ts`) — demo mode can read any attempt by id.
6. **Demo fallbacks leak into real mode** — `demo-user`, `local-student`, `local-teacher`, `fallbackUsers` hide configuration mistakes and return fake data.
7. **Client-supplied `customTest` trusted for scoring** — `/api/mocks/[testId]/submit` will score an inline test the client sends (`backend/src/services/mockService.ts`). It is not persisted, but it can produce a fabricated result the UI may cache locally.
8. **Subject-id mismatch in revision storage edits** — see item 4.

---

## 6. Suggestions

**Auth & API**
- Add one shared auth layer (`requireStudent`, `requireTeacher`, `requireAdmin`) and use it on every route; require auth on tutor, QOTD evaluation, revision PDF/view.
- Move demo mode behind a server-only variable that cannot be set in production.
- Validate every request body with a schema (e.g. Zod) and return consistent `400`s.
- Add per-user quotas/rate limits (Redis/Upstash) instead of process memory.

**Files & storage**
- Never accept a path from the client. Resolve `id → DB row → storage_path`, then `path.resolve` + `startsWith(baseDir)`; allow only `.pdf`.
- Restrict `bucket`/`pdfUrl` to a server-side allow-list; reject external URLs.
- Keep the new `safePdfPath()` as the single choke point for all PDF paths.

**Database**
- Promote users only through the admin backend (already the case); never from metadata.
- Add `UNIQUE` on `profiles.email` and `reg_no`.
- Restrict profile `UPDATE` to `full_name`, `section` (and possibly `class_level`); make `role`, `email`, `reg_no` immutable for students.
- Add `SET search_path = public, pg_temp` to all `SECURITY DEFINER` functions.
- Add RLS tests: “student cannot read another student / cannot read exam keys / cannot change role”.

**Frontend**
- User-scope `clientCache` keys and clear memory + `localStorage` + CacheStorage + token cache on logout.
- Exclude authenticated `/api/*` routes from the service worker, or include the user id in the cache name.
- Add security headers (start CSP in report-only), and self-host fonts.

**Ops / process**
- CI gates: `tsc --noEmit`, tests, `npm audit`, production build.
- Add path-traversal and role-escalation regression tests.
- Trim `X-Server-Cache-*` headers; do not expose cache internals.
- Add audit logging for admin actions and data-retention/delete flow for minors' records.

---

## 7. Verification performed

- `npm audit --omit=dev` → **0 vulnerabilities** in both `frontend/` and `backend/`.
- `npx tsc --noEmit` → passes in both `frontend/` and `backend/`.
- `npx next build` → passes in both `frontend/` and `backend/` (validates the new headers and the admin-only cache route).
- Grep for `x-dev-role` in `backend/src` and `frontend/src` → no matches.
- Manual review of the five critical paths above.

---

## 8. Files changed by the fixes

```
backend/src/functions/mocks.ts                     # C3: remove x-dev-role trust
backend/src/functions/revision.ts                  # C3: remove x-dev-role trust
backend/src/services/revisionService.ts            # C1/C2/H1: safe paths, sandboxing, allow-listed signing
backend/src/functions/adminUsers.ts                # H2: teacher no longer gets admin APIs
backend/src/functions/qotd.ts                      # H5: require a signed-in user for evaluation
backend/src/functions/tutor.ts                     # H6: require a signed-in user in production
backend/src/services/mockService.ts                # H7: only published tests by ID
frontend/src/lib/mocks.ts                          # C3: stop sending x-dev-role
frontend/src/lib/revisionClient.ts                 # C3: stop sending x-dev-role
frontend/src/lib/clientCache.ts                    # H4: user-scoped cache + full clear
frontend/src/lib/apiAuth.ts                        # H4: token cache tied to user id
frontend/src/lib/auth.ts                           # H4: set scope, clear caches on sign-out
frontend/public/sw.js                              # H4: scoped API cache, no private page cache
database/migrations/sync_profiles_to_auth_users.sql# C5: force role='student'
database/migrations/harden_new_user_role.sql       # C5: migration for live DBs
database/migrations/harden_profile_rls.sql         # H3: immutable identity fields + unique indexes
database/migrations/harden_storage_policies.sql    # M2: authenticated-only storage reads
database/migrate.mjs                               # register new migrations
database/policies/security_policies.sql            # H3: hardened profile policy
database/policies/revision_policies.sql            # M2: authenticated-only storage reads
frontend/next.config.ts                            # M1: CSP, HSTS, frame/referrer/permissions headers
backend/src/app/api/admin/login/route.ts           # M3: sanitised client IP
backend/src/config/adminKey.ts                     # M3/M7: safe cookie parse, bounded + global limits
backend/src/app/api/cache/status/route.ts          # M4: admin-only cache status/sync
backend/src/lib/serverCache.ts                     # M5: no PII on disk, 0600 snapshot
backend/src/config/supabaseAdmin.ts                # M6: 30 s role cache, no stale serving
docs/security-audit-2026-11-12.md                  # this report
```

## 9. Suggested next steps (after this branch)

1. Add CI and regression tests: path traversal, role escalation, cross-user cache isolation, unpublished test access, cache-status authorisation.
2. Fix the remaining functional bugs in section 5 (profile cache self-invalidation, SW mutation invalidation, revision publish state, attempt ownership for non-UUID users, client-supplied `customTest`).
3. Move demo mode behind a server-only variable (C4 operational warning).
4. Replace the in-memory rate limits with a shared store (Redis/Upstash) so they survive restarts and work across instances.
5. Review the plaintext server cache snapshot retention (PII is no longer persisted, but non-PII content remains).
6. Add audit logging for admin actions and a data-retention/delete flow for minors' records.
