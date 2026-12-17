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
