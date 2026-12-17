import fs from "node:fs";
import path from "node:path";

let loaded = false;

export function parseEnvContent(content: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const cleaned = line.startsWith("export ") ? line.slice(7).trim() : line;
    const eqIdx = cleaned.indexOf("=");
    if (eqIdx === -1) continue;
    const key = cleaned.slice(0, eqIdx).trim();
    let val = cleaned.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    } else {
      const commentIdx = val.indexOf(" #");
      if (commentIdx !== -1) val = val.slice(0, commentIdx).trim();
    }
    if (key) out[key] = val;
  }
  return out;
}

export function normalizeEnvAliases(): void {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_URL) {
    process.env.NEXT_PUBLIC_SUPABASE_URL = process.env.SUPABASE_URL;
  }
  if (!process.env.SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_URL) {
    process.env.SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
  }
  if (!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY && process.env.SUPABASE_ANON_KEY) {
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
  }
  if (!process.env.SUPABASE_ANON_KEY && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    process.env.SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  }
  if (
    !process.env.NEXT_PUBLIC_REVISION_STORAGE_BUCKET &&
    process.env.REVISION_STORAGE_BUCKET
  ) {
    process.env.NEXT_PUBLIC_REVISION_STORAGE_BUCKET =
      process.env.REVISION_STORAGE_BUCKET;
  }
  if (
    !process.env.REVISION_STORAGE_BUCKET &&
    process.env.NEXT_PUBLIC_REVISION_STORAGE_BUCKET
  ) {
    process.env.REVISION_STORAGE_BUCKET =
      process.env.NEXT_PUBLIC_REVISION_STORAGE_BUCKET;
  }
}

/**
 * Loads environment variables strictly from the repository root's `.env` file (if present),
 * while preserving any in-memory environment variables (e.g. injected by Railway/Docker).
 * Never reads `webapp/.env.local` or `.env.local`.
 */
export function ensureRootEnvLoaded(): void {
  if (loaded) {
    normalizeEnvAliases();
    return;
  }
  loaded = true;

  try {
    const cwd = process.cwd();
    const isInsideWebapp = path.basename(cwd) === "webapp";
    const rootDir = isInsideWebapp ? path.resolve(cwd, "..") : cwd;

    const rootEnvPath = path.join(/*turbopackIgnore: true*/ rootDir, ".env");
    if (fs.existsSync(/*turbopackIgnore: true*/ rootEnvPath)) {
      const parsed = parseEnvContent(
        fs.readFileSync(/*turbopackIgnore: true*/ rootEnvPath, "utf8")
      );
      for (const [key, value] of Object.entries(parsed)) {
        if (process.env[key] === undefined || process.env[key] === "") {
          process.env[key] = value;
        }
      }
    }
  } catch {
    // Ignore filesystem errors in restricted/container environments; rely on in-memory process.env
  }

  normalizeEnvAliases();
}

export function getPublicRuntimeEnv(): Record<string, string> {
  ensureRootEnvLoaded();
  return {
    NEXT_PUBLIC_SUPABASE_URL:
      (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "").trim(),
    NEXT_PUBLIC_SUPABASE_ANON_KEY:
      (
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
        process.env.SUPABASE_ANON_KEY ||
        ""
      ).trim(),
    NEXT_PUBLIC_REVISION_STORAGE_BUCKET:
      (
        process.env.NEXT_PUBLIC_REVISION_STORAGE_BUCKET ||
        process.env.REVISION_STORAGE_BUCKET ||
        ""
      ).trim(),
    NEXT_PUBLIC_REVISION_BUCKET:
      (
        process.env.NEXT_PUBLIC_REVISION_BUCKET ||
        process.env.REVISION_BUCKET ||
        ""
      ).trim(),
  };
}

ensureRootEnvLoaded();
