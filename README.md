# BoardPrep-cvbokaro

A board exam practice app for Class 10 and Class 12 students. Students practise with previous-year papers, take timed mock tests, revise from cheat sheets and short videos, ask doubts, and ask an AI tutor. Sign-in is by an email code, using the list of students that their school uploads.

## Run it (one double-click)

1. Install **Node.js 20 or newer** from https://nodejs.org (the LTS version). On a Mac you can also run `brew install node`.
2. Start it: 
   - **Windows:** double-click **`start.bat`**.
   - **macOS:** double-click **`start.command`**, or run `bash start.sh` in Terminal.
   - **Linux:** run `bash start.sh`.

If macOS refuses to open it the first time, run `chmod +x *.sh *.command` in the project folder, then try again.

The first run installs every package, creates `.env` if it is missing, builds the site and opens it in your browser. Later runs only install what changed. Add `dev` for developer mode, which reloads on every save: `start.bat dev` (Windows) or `bash start.sh dev` (Mac and Linux).

There is **one** environment file, `.env`. Copy `.env.example` and fill it in:

| Keys | Used by | Secret? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser + server | no, they are public |
| `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `ADMIN_ACCESS_KEY`, `DATABASE_URL` | server only | **yes, never share them** |

Without keys the site still opens, but sign-in says it is not connected.

## How it fits together

One Next.js app serves both the pages and the API:

``` 
 Browser ──►  webapp/  ──►  src/app/**/page.tsx    the pages students see
                 │
                 ├──────►  src/app/api/**/route.ts  the API (/api/doubts, /api/tutor, …)
                 │             │
                 │             ▼
                 │         src/functions/ → src/services/ → src/config/supabaseAdmin.ts
                 ▼
              Supabase    database, email sign-in, file storage
              (database/ holds the SQL that builds it)
```

Next.js runs the pages and the API routes on the same server, on the same port, so there is no proxy and no second app. Secret keys are readable only by code in `api/`, `functions/`, `services/` and `config/` — that code never gets sent to the browser. The browser only ever receives the `NEXT_PUBLIC_*` keys.

## Folders

| Folder | What it is |
|---|---|
| `webapp/` | The whole app. Next.js, React, TypeScript, plain CSS. |
| `webapp/src/app/` | Routes: `**/page.tsx` is a screen, `**/route.ts` is an API endpoint. |
| `webapp/src/components/` | The pieces (cards, folders, chat, forms). |
| `webapp/src/functions/` | API request handlers: read the request, check the user, call a service. |
| `webapp/src/services/` | The real work: doubts, AI tutor, papers, mocks, the syllabus matcher. |
| `webapp/src/config/` | Server-only keys and the Supabase admin connection. |
| `webapp/src/lib/` | Shared helpers: browser Supabase client, scoring, GSAP effects. |
| `webapp/src/styles/` | The design. `tokens.css` holds every colour. |
| `database/` | SQL migrations for Supabase and the script that runs them (`npm run migrate`). |
| `docs/` | Product, architecture, security, API and contributing notes. |
| `start.bat`, `start.sh`, `start.command` | The one-time setup and launcher for Windows, Mac and Linux. |
| `webapp/src/app/student/`, `webapp/src/app/teacher/`, `webapp/src/app/admin/` | The three portals (also at `/student`, `/teacher`, `/admin`). |

To set up the database, run `bash db-setup.sh` (Mac and Linux) or double-click `db-setup.bat` (Windows). It runs `database/migrate.mjs`, `policies.mjs` and `seed.mjs` (each SQL file runs once and is remembered). It reads `DATABASE_URL` from `.env`; without it the database step is skipped and the app still starts.

The first start builds the real site (about a minute), then runs it fast. To work on the code with reload on every save, run `start.bat dev` (or `bash start.sh dev`).

- Sign in with an email code (no password)
- Previous-year papers in year folders, opened as a PDF
- Timed mock tests with a question list, mark for review and a result with topic scores
- Revision cheat sheets and short videos by subject
- Doubts: write a question and a teacher answers it
- Ask AI anywhere: a floating button, or highlight text on a page and tap "Ask AI about this"
- Streak, XP and a question of the day

Students and teachers have separate sign-in pages: `/student` and `/teacher` (admins use `/admin`).

For a quick demo, type `009` in the email box: the launcher (which sets `BOARDPREP_DEMO_LOGIN=1` at run time) starts a demo admin session for that local run.

Admins sign in with the admin key (typed in the email box) and answer doubts on the Admin screen.

## Safe by design

- Only the public Supabase keys reach the browser. The service key is read solely by server code (`src/config/supabaseAdmin.ts`) and never leaves the server.
- Every database table has Row Level Security on, so the database itself decides who can read what.
- Sign-in codes are made and checked by Supabase, never by our own code.
- The admin key must be at least 16 characters, is checked on the server, and wrong tries are limited. The short `009` demo login is a server-side, run-time flag set by the launcher; it is never baked into the build, and a server started without it rejects `009` and `Bearer admin`.

More in [docs/security.md](docs/security.md).

## Learn more

1. [Product requirements](docs/prd.md)
2. [Architecture](docs/architecture.md)
3. [Security](docs/security.md)
4. [API](docs/api.md)
5. [Working together](docs/CONTRIBUTING.md)
6. [How GSAP is used](docs/gsap-report.md)

## Everyday commands

```bash
bash start.sh dev   # macOS/Linux: developer mode (start.bat dev on Windows)
npm run dev         # from the repo root (runs webapp/): developer mode
npm run typecheck   # from the repo root: check the TypeScript
npm test            # from the repo root: admin key tests
npm run migrate     # from the repo root: run the SQL migrations on Supabase
```

When you start the app by hand instead of through a launcher, prefix the command with `BOARDPREP_DEMO_LOGIN=1` so the `009` demo sign-in works. It is a server-only, run-time flag: a build started without it rejects `009` and `Bearer admin`, so the compiled app is safe to deploy. The flag is never baked in by the launcher.
