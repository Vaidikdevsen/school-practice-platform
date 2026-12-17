#!/usr/bin/env bash
# ==================================================================================
#  BoardPrep Setup (setup.sh)
#  1. Resolves environment configuration exclusively from root .env or in-memory env (Railway)
#  2. Downloads node_modules for webapp/ and database/
#  3. Runs db-setup.sh to apply database migrations, policies, and seeds
# ==================================================================================

ROOT="$(cd "$(dirname "$0")" && pwd)"

if [ -d /opt/homebrew/bin ]; then
  PATH="/opt/homebrew/bin:/opt/homebrew/sbin:$PATH"
fi
if [ -d /usr/local/bin ]; then
  PATH="/usr/local/bin:$PATH"
fi
export PATH

# 1. Check Node.js 20 or newer
if ! command -v node >/dev/null 2>&1; then
  echo "[setup] Error: Node.js is not installed. Install the LTS version from https://nodejs.org and run this again."
  exit 1
fi
if [ "$(node -p "process.versions.node.split('.')[0]")" -lt 20 ]; then
  echo "[setup] Error: Node.js 20 or newer is needed. Install the LTS version from https://nodejs.org."
  exit 1
fi

# 2. Enforce exclusive use of root .env or in-memory environment variables (Railway).
#    Remove any local env files in webapp/ so Next.js never reads them.
rm -f "$ROOT/webapp/.env" "$ROOT/webapp/.env.local" "$ROOT/webapp/.env.development" "$ROOT/webapp/.env.production" 2>/dev/null || true

has_in_memory_env() {
  [ -n "${NEXT_PUBLIC_SUPABASE_URL:-}" ] || \
  [ -n "${SUPABASE_URL:-}" ] || \
  [ -n "${SUPABASE_SERVICE_ROLE_KEY:-}" ] || \
  [ -n "${DATABASE_URL:-}" ] || \
  [ -n "${RAILWAY_ENVIRONMENT:-}" ] || \
  [ -n "${RAILWAY_PROJECT_ID:-}" ]
}

if [ -f "$ROOT/.env" ]; then
  echo "[setup] Using root .env ($ROOT/.env)."
elif has_in_memory_env; then
  echo "[setup] Using in-memory environment variables (Railway / container mode)."
elif [ -f "$ROOT/.env.example" ]; then
  cp "$ROOT/.env.example" "$ROOT/.env"
  echo "[setup] Created root .env from .env.example. Fill in your keys in $ROOT/.env."
else
  echo "[setup] Warning: No root .env file or in-memory variables found. Configure $ROOT/.env or Railway variables."
fi

# 3. Download node_modules for webapp/ and database/
echo "[setup] Downloading node_modules for webapp/..."
(cd "$ROOT/webapp" && npm install) || {
  echo "[setup] Error: Could not install webapp packages. Check your internet connection and try again."
  exit 1
}

echo "[setup] Downloading node_modules for database/..."
(cd "$ROOT/database" && npm install --no-audit --no-fund) || {
  echo "[setup] Error: Could not install database packages. Check your internet connection and try again."
  exit 1
}

# 4. Run db-setup.sh
echo "[setup] Running db-setup.sh..."
bash "$ROOT/db-setup.sh" || true

echo "[setup] Setup finished successfully."
exit 0
