#!/usr/bin/env bash
# ./start.sh             builds the unified Next.js server once, then starts it.
# ./start.sh dev         runs the development server, which reloads on every save.
# ./start.sh --no-build  starts the pre-built server directly (used by Dockerfile / Railway).
# Works on macOS, Linux, Docker, and Railway. On Windows use start.bat.
ROOT="$(cd "$(dirname "$0")" && pwd)"

if [ -d /opt/homebrew/bin ]; then
  PATH="/opt/homebrew/bin:/opt/homebrew/sbin:$PATH"
fi
if [ -d /usr/local/bin ]; then
  PATH="/usr/local/bin:$PATH"
fi
export PATH

port_open() {
  (echo > "/dev/tcp/127.0.0.1/$1") 2>/dev/null
}

open_url() {
  if command -v open >/dev/null 2>&1; then
    open "$1"
  elif command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$1" >/dev/null 2>&1 &
  fi
}

# 1. Node.js 20 or newer
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed. Install the LTS version from https://nodejs.org and run this again."
  exit 1
fi
if [ "$(node -p "process.versions.node.split('.')[0]")" -lt 20 ]; then
  echo "Node.js 20 or newer is needed. Install the LTS version from https://nodejs.org."
  exit 1
fi

# 2. Enforce exclusive use of root .env + in-memory environment variables.
#    Remove any local env files in webapp/ so Next.js never reads them.
rm -f "$ROOT/webapp/.env" "$ROOT/webapp/.env.local" "$ROOT/webapp/.env.development" "$ROOT/webapp/.env.production" 2>/dev/null || true

# Load root .env into memory ONLY for variables that are not already set in memory (so Railway vars take precedence).
if [ -f "$ROOT/.env" ]; then
  while IFS= read -r raw_line || [ -n "$raw_line" ]; do
    line="$(printf '%s' "$raw_line" | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//' -e 's/\r$//')"
    case "$line" in
      ""|\#*) continue ;;
    esac
    line="${line#export }"
    case "$line" in
      *=*)
        key="${line%%=*}"
        val="${line#*=}"
        key="$(printf '%s' "$key" | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//')"
        val="$(printf '%s' "$val" | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//')"
        if [[ "$val" == \"*\" && "$val" == *\" ]]; then
          val="${val:1:${#val}-2}"
        elif [[ "$val" == \'*\' && "$val" == *\' ]]; then
          val="${val:1:${#val}-2}"
        else
          val="${val%% \#*}"
        fi
        if [ -n "$key" ] && [ -z "${!key:-}" ]; then
          export "$key=$val"
        fi
        ;;
    esac
  done < "$ROOT/.env"
fi

# Map between NEXT_PUBLIC_* and unprefixed aliases in memory
if [ -z "${NEXT_PUBLIC_SUPABASE_URL:-}" ] && [ -n "${SUPABASE_URL:-}" ]; then
  export NEXT_PUBLIC_SUPABASE_URL="$SUPABASE_URL"
fi
if [ -z "${SUPABASE_URL:-}" ] && [ -n "${NEXT_PUBLIC_SUPABASE_URL:-}" ]; then
  export SUPABASE_URL="$NEXT_PUBLIC_SUPABASE_URL"
fi
if [ -z "${NEXT_PUBLIC_SUPABASE_ANON_KEY:-}" ] && [ -n "${SUPABASE_ANON_KEY:-}" ]; then
  export NEXT_PUBLIC_SUPABASE_ANON_KEY="$SUPABASE_ANON_KEY"
fi
if [ -z "${SUPABASE_ANON_KEY:-}" ] && [ -n "${NEXT_PUBLIC_SUPABASE_ANON_KEY:-}" ]; then
  export SUPABASE_ANON_KEY="$NEXT_PUBLIC_SUPABASE_ANON_KEY"
fi

has_in_memory_env() {
  [ -n "${NEXT_PUBLIC_SUPABASE_URL:-}" ] || \
  [ -n "${SUPABASE_URL:-}" ] || \
  [ -n "${SUPABASE_SERVICE_ROLE_KEY:-}" ] || \
  [ -n "${DATABASE_URL:-}" ] || \
  [ -n "${RAILWAY_ENVIRONMENT:-}" ] || \
  [ -n "${RAILWAY_PROJECT_ID:-}" ]
}

if [ ! -f "$ROOT/.env" ] && ! has_in_memory_env; then
  echo "[BoardPrep] Warning: Neither root .env ($ROOT/.env) nor in-memory environment variables were found."
fi

# 3. If node_modules are not downloaded yet, run setup.sh
if [ ! -d "$ROOT/webapp/node_modules" ]; then
  echo "[BoardPrep] node_modules not found. Running setup.sh..."
  bash "$ROOT/setup.sh" || {
    echo "Setup failed. Fix the error above and try again."
    exit 1
  }
fi

# 4. Local demo shortcut (009 in the email box).
#    Enabled automatically only for local runs (not on Railway unless BOARDPREP_DEMO_LOGIN=1 is explicitly set).
if [ -z "${RAILWAY_ENVIRONMENT:-}" ] && [ -z "${RAILWAY_PROJECT_ID:-}" ] && [ "${NODE_ENV:-}" != "production" ]; then
  export BOARDPREP_DEMO_LOGIN="${BOARDPREP_DEMO_LOGIN:-1}"
  echo "[BoardPrep] Demo login (009) is ENABLED for this local run."
fi

# 5. Build the unified Next.js server (unless "dev" or "--no-build" when build already exists)
MODE="${1:-start}"
if [ "$MODE" != "dev" ]; then
  if [ "$MODE" = "--no-build" ] && [ -d "$ROOT/webapp/.next" ]; then
    echo "[BoardPrep] Using existing production build in webapp/.next."
  else
    echo "Building BoardPrep..."
    if ! (cd "$ROOT/webapp" && npm run build); then
      echo "Clearing build cache and retrying..."
      rm -rf "$ROOT/webapp/.next"
      if ! (cd "$ROOT/webapp" && npm run build); then
        echo "The build failed. Read the message above, or run: bash start.sh dev"
        exit 1
      fi
    fi
  fi
fi

# 6. Port & Host resolution:
#    If PORT is already set in memory (e.g. by Railway), honor it directly.
#    Otherwise, find a free local port starting at 3000 (up to 3010).
if [ -n "${PORT:-}" ]; then
   TARGET_PORT="$PORT"
else
  TARGET_PORT=3000
  while port_open "$TARGET_PORT"; do
    TARGET_PORT=$((TARGET_PORT + 1))
    if [ "$TARGET_PORT" -gt 3010 ]; then
      echo "No free port between 3000 and 3010. Close another app and run this again."
      exit 1
    fi
  done
  export PORT="$TARGET_PORT"
fi

HOST="0.0.0.0"

# 7. Open the browser once the server answers (only on local desktop environments)
if [ -z "${RAILWAY_ENVIRONMENT:-}" ] && [ -z "${RAILWAY_PROJECT_ID:-}" ] && [ ! -f /.dockerenv ]; then
  (
    i=0
    while [ "$i" -lt 120 ]; do
      if curl -fsS --max-time 2 "http://127.0.0.1:$PORT" >/dev/null 2>&1; then
        open_url "http://localhost:$PORT"
        break
      fi
      sleep 1
      i=$((i + 1))
    done
  ) &
fi

echo "Starting BoardPrep at http://$HOST:$PORT ..."
cd "$ROOT/webapp" || exit 1
if [ "$MODE" = "dev" ]; then
  exec npm run dev -- -H "$HOST" -p "$PORT"
else
  exec npm run start -- -H "$HOST" -p "$PORT"
fi
