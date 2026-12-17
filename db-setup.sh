#!/usr/bin/env bash
# ==================================================================================
#  BoardPrep Database Setup (db-setup.sh)
#  Runs the .mjs scripts in database/ in order: migrate.mjs -> policies.mjs -> seed.mjs
#  Reads DATABASE_URL from in-memory environment variables (Railway) or root .env.
# ==================================================================================

ROOT="$(cd "$(dirname "$0")" && pwd)"

# 1. Check Node.js
if ! command -v node >/dev/null 2>&1; then
  echo "[db-setup] Error: Node.js is not installed. Install Node.js from https://nodejs.org and try again."
  exit 1
fi

cd "$ROOT/database" || {
  echo "[db-setup] Error: Could not find the database/ directory."
  exit 1
}

# 2. Install database dependencies if missing
if [ ! -d node_modules ]; then
  echo "[db-setup] Installing database packages..."
  npm install --no-audit --no-fund || {
    echo "[db-setup] Error: Database package installation failed."
    exit 1
  }
fi

# 3. Run each .mjs script in order (migrate.mjs, policies.mjs, seed.mjs)
SCRIPTS=("migrate.mjs" "policies.mjs" "seed.mjs")

for script in "${SCRIPTS[@]}"; do
  echo ""
  echo "------------------------------------------------------------"
  echo "[db-setup] Running $script ..."
  echo "------------------------------------------------------------"

  OUTPUT="$(node "$script" 2>&1)"
  CODE=$?
  echo "$OUTPUT"

  if [ "$CODE" -eq 0 ]; then
    echo "[db-setup] $script completed."
  elif [ "$CODE" -eq 2 ]; then
    echo "[db-setup] DATABASE_URL is not configured in root .env or in-memory environment. Skipping database setup."
    exit 0
  elif echo "$OUTPUT" | grep -qi "already exists\|duplicate key"; then
    echo "[db-setup] Notice: 'already exists' encountered in $script. Moving on to the next process..."
  else
    echo "[db-setup] Warning: $script exited with code $CODE. Moving on to the next process..."
  fi
done

echo ""
echo "============================================================"
echo "[db-setup] All database setup processes finished."
echo "============================================================"
exit 0
