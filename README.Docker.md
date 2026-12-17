# Docker: BoardPrep, local Supabase, and Cloudflare Quick Tunnel

This setup runs BoardPrep in Docker, proxies its Supabase API through the same
origin, and opens a temporary public URL using Cloudflare's free Quick Tunnel.
The Supabase CLI starts the local Supabase containers through Docker Desktop.
Quick Tunnels have a temporary URL and are for testing, not production.

## Windows setup

1. Start Docker Desktop.
2. Run `setup.bat`. It installs the root, app, and database packages. Note:
   `setup.bat` already calls `db-setup.bat`; if `DATABASE_URL` is set, that
   first database setup uses that URL. To avoid running migrations against a
   hosted database, remove/comment `DATABASE_URL` in `.env` before setup.
3. Start local Supabase from the repository root:

   ```powershell
   npx supabase start
   ```

4. Run `npx supabase status -o env` and use its local API URL, anon key,
   service-role key, and database URL to fill the root `.env` with:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=/supabase
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<local ANON_KEY>
   SUPABASE_URL=http://host.docker.internal:54321
   SUPABASE_SERVICE_ROLE_KEY=<local SERVICE_ROLE_KEY>
   DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres
   ```

   Keep `.env` private. Do not copy the service-role key into any
   `NEXT_PUBLIC_*` variable or share the output of `supabase status`.
5. After local Supabase is ready, run `.\db-setup.bat` to apply the database
   setup. `start-docker.bat` does not start Supabase or run database setup.
6. Start the app and tunnel with Compose Watch:

   ```powershell
   .\start-docker.bat
   ```

   Get the public URL from the cloudflared logs:

   ```powershell
   docker compose logs -f cloudflared
   ```

Open the `https://….trycloudflare.com` address printed in the tunnel logs.
The app is also available locally at http://localhost:3000. Browser Supabase
requests use `/supabase`, which the gateway forwards to the local Supabase API.

The Quick Tunnel URL changes when restarted. If email confirmation or Auth
redirects are enabled, update the local Supabase Auth URL/redirect settings in
Studio (http://localhost:54323) to allow the current Quick Tunnel URL.

## Stop services

```powershell
docker compose down
npx supabase stop
```

The Supabase local stack is separate from Compose and is stopped with the CLI.
Use disposable test data only: this exposes your local app and Supabase API to
the public internet for as long as the tunnel is running.

## Ubuntu Server

From the repository root, start Supabase and apply database setup separately
if you are using the local stack, then run the launcher:

```bash
npx supabase start
bash db-setup.sh
chmod +x start-docker.sh
./start-docker.sh
```

Compose Watch rebuilds the app when files under `webapp/` change. It ignores
`.next` and `node_modules`. This requires Docker Compose v2.22 or newer.

Press **Ctrl+C** to stop the Compose services. To stop them from another
terminal, run `docker compose down` from the repository root. Supabase is
managed separately; stop it with `npx supabase stop`.

## Deploying your application to the cloud

For a regular image build, run `docker build -t myapp .`. If your cloud uses a
different CPU architecture than your development machine, specify a platform,
for example `docker build --platform=linux/amd64 -t myapp .`.

Consult Docker's [getting started](https://docs.docker.com/go/get-started-sharing/)
docs for more detail.
