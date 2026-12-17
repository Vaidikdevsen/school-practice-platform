# BoardPrep: Architecture

## 1. Two parts, one app

```
Browser ──► webapp/ (Next.js: pages + /api routes, one server on port 3000) ──► Supabase
```

| Part | Technology | Job |
|---|---|---|
| `webapp/` | Next.js, React, TypeScript, CSS | Both what students see and the API. Pages live in `src/app/**/page.tsx`; API endpoints in `src/app/api/**/route.ts`. |
| Supabase | Postgres, Auth, Storage | Data, email sign-in and the private papers bucket. SQL is in `database/`. |

One server is safe because Next.js only ships the code a page actually imports to the browser. Route handlers, `functions/`, `services/` and `config/` are never imported by a page component, so the service key, Gemini key and admin key stay on the server. The only values that reach the browser are the `NEXT_PUBLIC_*` ones.

## 2. App layout

```
webapp/src/
  app/            routes: **/page.tsx = screen, **/route.ts = API endpoint
  functions/      the handlers: read the request, check who is asking, call a service, answer
  services/       the real work: doubts, AI tutor, papers, the syllabus matcher
  config/         server-only keys, the Supabase admin connection and admin key rules
  lib/            shared helpers: browser Supabase client, scoring, types, GSAP effects
  components/     React pieces
  styles/         design tokens and per-area CSS
```

A request travels: `app/api/**/route.ts` → handler (`functions/`) → service (`services/`) → Supabase.

## 3. Sign-in and roles

1. The student enters their email. The app checks it against the school's list, then Supabase emails a 6-digit code.
2. The student enters the code. Supabase verifies it and creates a session.
3. The website reads the student's row in `profiles` for the role. The role lives only there, never in anything the user can edit.
4. API calls carry the session token. Each handler checks it with Supabase before doing anything.
5. Admin key: a long secret typed in the email box. The server checks it and sets a signed cookie for 8 hours. See `webapp/src/config/adminKey.ts`.

Hiding a button in the website is only for neatness. Row Level Security and the backend checks are the real protection.

## 4. Main tables (Row Level Security on every one)

| Table | Purpose |
|---|---|
| `profiles` | user id, name, role, class, email, registration number |
| `subjects`, `chapters` | the syllabus |
| `papers` | previous-year papers (the PDF files are in the private PYQS bucket) |
| `questions`, `tests`, `test_questions` | mock tests |
| `test_attempts`, `attempt_answers` | what a student submitted |
| `doubts` | a student's question and the teacher's answer |
| `tutor_messages` | the AI tutor chat history |

Answer keys sit apart from questions so a student can never fetch them.
