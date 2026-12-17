# webapp

The whole app: the website and the API, served by one Next.js server.

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
```

Run from the repo root instead and the root scripts call into here:
`npm run dev`, `npm run build`, `npm run typecheck`, `npm test`.

Keys go in `.env` (copy `.env.example`). `NEXT_PUBLIC_*` values are
public; every other key is server-only and must never be imported by a component.

## Where things are

```
src/app/          routes: **/page.tsx is a screen, **/route.ts is an API endpoint
src/functions/    API handlers: read the request, check the user, call a service
src/services/     the real work: doubts, AI tutor, papers, mocks, syllabus matcher
src/config/       server-only keys and the Supabase admin connection
src/components/   the pieces (cards, folders, chat, forms); reactbits/ holds animated components
src/lib/          shared helpers: browser Supabase client, scoring, types, GSAP effects (fx.ts)
src/data/         sample questions until they live in the database
src/styles/       the design: tokens.css has every colour, then one file per area
public/           images, the service worker, and the revision and book files
```

Colours live only in `src/styles/tokens.css`. Content files go in `public/revision` and
`public/books` (see the comments in `src/lib/revision.ts` and `src/lib/books.ts`).

Other things worth knowing: dark is the default theme with a light option, Lite mode switches
off heavy effects on older phones (`src/lib/lite.ts`), and `docs/gsap-report.md` lists every
GSAP effect.

## Adding an API endpoint

1. `src/app/api/foo/route.ts` — export `GET`/`POST`/… and call your handler through
   `toBackendRequest` / `toNextResponse` (`src/lib/nextAdapter.ts`), like the other routes.
2. `src/functions/foo.ts` — validate the request and return `{ status, body }`.
3. `src/services/fooService.ts` — do the work with `getSupabaseAdmin()`.
4. Call it from a component with `fetch("/api/foo")`.
