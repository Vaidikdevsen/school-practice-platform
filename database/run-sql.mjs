// Shared runner used by migrate.mjs, policies.mjs and seed.mjs.
//
// Runs the given .sql files in order against DATABASE_URL. Each file runs inside a
// transaction and is recorded in public.applied_sql_files, so running it again
// skips files that already ran instead of failing on "already exists".
//
// Exit codes:
//   0 = ok
//   1 = a SQL file failed
//   2 = DATABASE_URL is not set (nothing was run)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));
const rootEnvPath = path.join(here, '..', '.env');
if (fs.existsSync(rootEnvPath)) {
  // override: false ensures in-memory environment variables (e.g. on Railway) take precedence
  dotenv.config({ path: rootEnvPath, override: false });
}

// Ordered with eu-west-1 first (matches project mvlwemlsqgidhauhebpi)
const SUPABASE_POOLER_REGIONS = [
  'eu-west-1',       // Ireland
  'ap-south-1',      // Mumbai (India)
  'ap-southeast-1',  // Singapore
  'us-east-1',       // N. Virginia
  'us-east-2',       // Ohio
  'us-west-1',       // N. California
  'us-west-2',       // Oregon
  'eu-central-1',    // Frankfurt
  'eu-west-2',       // London
  'eu-west-3',       // Paris
  'eu-central-2',    // Zurich
  'eu-north-1',      // Stockholm
  'ap-northeast-1',  // Tokyo
  'ap-northeast-2',  // Seoul
  'ap-southeast-2',  // Sydney
  'ca-central-1',    // Canada
  'sa-east-1',       // Sao Paulo
];

function stripSslMode(urlStr) {
  return urlStr.replace(/([?&])sslmode=[^&]+(&|$)/i, (_m, p1, p2) => (p2 === '&' ? p1 : ''));
}

function makeClient(connectionString, timeoutMs = 6000) {
  const cleanUrl = stripSslMode(connectionString);
  const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(cleanUrl);
  const isSupabasePooler = /\.pooler\.supabase\.com[:/]/i.test(cleanUrl);
  const allowSelfSigned =
    process.env.DB_SSL_ALLOW_SELF_SIGNED === '1' || isSupabasePooler;
  return new pg.Client({
    connectionString: cleanUrl,
    ssl: isLocal ? false : { rejectUnauthorized: !allowSelfSigned },
    connectionTimeoutMillis: timeoutMs,
  });
}

function parseSupabaseDirectUrl(rawUrl) {
  const m = rawUrl
    .trim()
    .match(/^(postgres(?:ql)?:\/\/)([^:\/]+):([\s\S]+)@db\.([a-z0-9]+)\.supabase\.co(?::(\d+))?(\/[^\s?]*)?(\?[^\s]*)?$/i);
  if (!m) return null;
  const [, protocol, rawUser, rawPass, projectRef, , dbPath] = m;
  let decodedPass = rawPass;
  try {
    decodedPass = decodeURIComponent(rawPass);
  } catch {
    decodedPass = rawPass;
  }
  const encodedPass = encodeURIComponent(decodedPass);
  const baseUser = rawUser.includes('.') ? rawUser.split('.')[0] : rawUser;
  return {
    protocol,
    user: `${baseUser}.${projectRef}`,
    encodedPass,
    projectRef,
    dbPath: dbPath || '/postgres',
  };
}

let cachedPoolerHost = null;

async function connectWithPoolerFallback(rawUrl, label) {
  const parsed = parseSupabaseDirectUrl(rawUrl);

  // If we already discovered the working pooler host in this process, use it immediately
  if (parsed && cachedPoolerHost) {
    const fastUrl = `${parsed.protocol}${parsed.user}:${parsed.encodedPass}@${cachedPoolerHost}:5432${parsed.dbPath}`;
    const client = makeClient(fastUrl, 6000);
    await client.connect();
    return client;
  }

  const primary = makeClient(rawUrl);
  try {
    await primary.connect();
    return primary;
  } catch (err) {
    await primary.end().catch(() => {});
    const errorMessage = String(err?.message || '');
    const isDnsOrNetError =
      err &&
      (err.code === 'ENOTFOUND' ||
        err.code === 'EAI_AGAIN' ||
        err.code === 'ENETUNREACH' ||
        err.code === 'EHOSTUNREACH' ||
        err.code === 'ETIMEDOUT' ||
        errorMessage.includes('ENOTFOUND') ||
        /timeout expired|connection timed out|connect timeout/i.test(errorMessage));

    if (!isDnsOrNetError || !parsed) {
      throw err;
    }

    const { protocol, user, encodedPass, projectRef, dbPath } = parsed;
    console.log(
      `[${label}] Direct host db.${projectRef}.supabase.co has no IPv4 record on this network. Auto-discovering IPv4 Session Pooler...`
    );

    const candidates = [];
    for (const prefix of ['aws-0', 'aws-1']) {
      for (const region of SUPABASE_POOLER_REGIONS) {
        const host = `${prefix}-${region}.pooler.supabase.com`;
        candidates.push({
          host,
          url: `${protocol}${user}:${encodedPass}@${host}:5432${dbPath}`,
        });
      }
    }

    const BATCH_SIZE = 6;
    for (let i = 0; i < candidates.length; i += BATCH_SIZE) {
      const batch = candidates.slice(i, i + BATCH_SIZE);
      const results = await Promise.all(
        batch.map(async (item) => {
          const client = makeClient(item.url, 5000);
          try {
            await client.connect();
            return { status: 'connected', client, host: item.host };
          } catch (poolErr) {
            await client.end().catch(() => {});
            const msg = String(poolErr?.message || '');
            if (msg.includes('password authentication failed')) {
              return { status: 'bad_password', host: item.host };
            }
            return { status: 'skip', error: msg };
          }
        })
      );

      const badPass = results.find((r) => r.status === 'bad_password');
      if (badPass) {
        for (const r of results) {
          if (r.client) await r.client.end().catch(() => {});
        }
        throw new Error(
          `Found your Supabase pooler (${badPass.host}), but password authentication failed. Check the database password in DATABASE_URL.`
        );
      }

      const hit = results.find((r) => r.status === 'connected');
      if (hit) {
        for (const r of results) {
          if (r !== hit && r.client) await r.client.end().catch(() => {});
        }
        cachedPoolerHost = hit.host;
        console.log(`[${label}] Connected via IPv4 Session Pooler (${hit.host}:5432).`);
        return hit.client;
      }
    }

    throw new Error(
      `Could not reach db.${projectRef}.supabase.co (IPv6-only) or find an active Session Pooler.`
    );
  }
}

export async function runSqlFiles({ label, folder, files, force = false }) {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    console.warn(`[${label}] DATABASE_URL is not set in root .env or in-memory environment. Skipping.`);
    process.exit(2);
  }

  let client;
  try {
    client = await connectWithPoolerFallback(url, label);
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.applied_sql_files (
        file TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`);
    await client.query('ALTER TABLE public.applied_sql_files ENABLE ROW LEVEL SECURITY');
    await client.query(`
      DO $do$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.tables
          WHERE table_schema = 'public' AND table_name = 'profiles'
        ) THEN
          ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN NOT NULL DEFAULT FALSE;

          CREATE OR REPLACE FUNCTION public.is_admin()
          RETURNS BOOLEAN
          LANGUAGE plpgsql
          SECURITY DEFINER
          SET search_path = public, pg_temp
          AS $fn$
          BEGIN
            RETURN EXISTS (
              SELECT 1 FROM public.profiles
              WHERE id = auth.uid()
                AND role = 'admin'
                AND COALESCE(is_suspended, false) = false
            );
          END;
          $fn$;

          CREATE OR REPLACE FUNCTION public.is_teacher()
          RETURNS BOOLEAN
          LANGUAGE plpgsql
          SECURITY DEFINER
          SET search_path = public, pg_temp
          AS $fn$
          BEGIN
            RETURN EXISTS (
              SELECT 1 FROM public.profiles
              WHERE id = auth.uid()
                AND role = 'teacher'
                AND COALESCE(is_suspended, false) = false
            );
          END;
          $fn$;

          CREATE OR REPLACE FUNCTION public.is_teacher_or_admin()
          RETURNS BOOLEAN
          LANGUAGE plpgsql
          SECURITY DEFINER
          SET search_path = public, pg_temp
          AS $fn$
          BEGIN
            RETURN EXISTS (
              SELECT 1 FROM public.profiles
              WHERE id = auth.uid()
                AND role IN ('teacher', 'admin')
                AND COALESCE(is_suspended, false) = false
            );
          END;
          $fn$;
        END IF;
      END
      $do$;
    `);

    let ran = 0;
    for (const file of files) {
      const key = `${folder}/${file}`;
      const done = await client.query('SELECT 1 FROM public.applied_sql_files WHERE file = $1', [key]);
      if (done.rowCount && !force) {
        console.log(`[${label}] ${file}: already applied, skipping`);
        continue;
      }
      const sql = fs.readFileSync(path.join(here, folder, file), 'utf8');
      console.log(`[${label}] ${file}: running...`);
      try {
        await client.query('BEGIN');
        await client.query(sql);
        await client.query(
          'INSERT INTO public.applied_sql_files (file) VALUES ($1) ON CONFLICT (file) DO UPDATE SET applied_at = NOW()',
          [key]
        );
        await client.query('COMMIT');
        ran++;
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw new Error(`${file}: ${err.message}`);
      }
    }
    console.log(`[${label}] done (${ran} new, ${files.length - ran} already applied).`);
  } catch (err) {
    console.error(`[${label}] failed: ${err.message}`);
    process.exitCode = 1;
  } finally {
    if (client) {
      await client.end().catch(() => {});
    }
  }
}
