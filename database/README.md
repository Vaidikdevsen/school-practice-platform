# Database

SQL for Supabase (Postgres, Auth and Storage).

- `migrations/`: the SQL files, run in the order listed in `migrate.mjs`
- Row Level Security is on for every table. The table list is in `docs/architecture.md`.

Run the migrations on your Supabase project:

```bash
cd database
npm install
npm run migrate     # reads DATABASE_URL from ../.env
```

Run it by hand, only when you mean to change the database.

## Copy hosted data into local Supabase

Start Docker Desktop and the local Supabase stack from the repository root:

```powershell
supabase start
```

The root `.env` must contain the hosted project's `DATABASE_URL`,
`NEXT_PUBLIC_SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY`. Preview first:

```powershell
npm run migrate:local -- --dry-run
```

Then run `npm run migrate:local` and type `IMPORT` when prompted. The script
requires an empty local database, applies this folder's migrations and policies,
copies public table data and email Auth accounts/identities, then copies bucket
settings and current object files. It never writes to the hosted project. It
does not copy OAuth identities, active sessions, MFA factors, project/API keys,
or SMTP/provider settings; local Auth emails are captured by Supabase's local
mail UI. Object version history and per-object ownership metadata are not copied.
On success it switches the root `.env` to the local URL and keys, saving the
previous file as an ignored `.env.before-local-migration-*` backup. Keep that
backup private, and remove it once you no longer need the hosted credentials.

If an import is interrupted, the script can resume for the same hosted source.
To start over, remove/reset the local Supabase data only after confirming it is
disposable. Do not run this against a hosted destination.

## Copy local Supabase data to the hosted website

Set the root `.env` to the hosted website project's `DATABASE_URL`,
`NEXT_PUBLIC_SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY`. Start local
Supabase, then preview the transfer:

```powershell
npm run migrate:hosted -- --dry-run
```

The script uses `supabase status -o env` as the local source and the root `.env`
as the hosted destination. It refuses loopback destinations and destinations
that already contain public rows, Auth users/identities, storage objects, or
storage buckets.
After reviewing the preview, run `npm run migrate:hosted` and type `TRANSFER`,
or pass `--yes` for a non-interactive run. It applies the repository's
migrations and policies, copies public table rows, email Auth users/identities,
bucket settings, and object files. An interrupted transfer can resume against
the same source project.

OAuth identities, active sessions, MFA factors, Auth/provider configuration,
and storage object version history are not copied. Update hosted Auth redirect
URLs and provider settings separately. The script does not change `.env`.
