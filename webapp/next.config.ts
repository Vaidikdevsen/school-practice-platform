import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

const webappDir = import.meta.dirname;
const rootDir = path.resolve(webappDir, "..");

function parseEnvFile(filePath: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!fs.existsSync(filePath)) return out;
  const content = fs.readFileSync(filePath, "utf8");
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

// Exclusively load from the repository root's .env file (if present on disk).
// In-memory variables (such as Railway service variables) take precedence.
const rootEnv = parseEnvFile(path.join(rootDir, ".env"));

for (const [key, value] of Object.entries(rootEnv)) {
  if (process.env[key] === undefined || process.env[key] === "") {
    process.env[key] = value;
  }
}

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

const publicEnvFromRoot: Record<string, string> = {};
for (const [key, value] of Object.entries(process.env)) {
  if (key.startsWith("NEXT_PUBLIC_") && typeof value === "string" && value.length > 0) {
    publicEnvFromRoot[key] = value;
  }
}

const isDev = process.env.NODE_ENV !== "production";

// Supabase is the only third-party origin the browser talks to. Auth, storage and realtime
// (websocket) all live under the project origin, so a wildcard keeps custom domains working.
const supabaseOrigin = (() => {
  try {
    const raw = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
    return raw ? new URL(raw).origin : "";
  } catch {
    return "";
  }
})();

const connectSources = [
  "'self'",
  "https://*.supabase.co",
  "wss://*.supabase.co",
  ...(process.env.NEXT_PUBLIC_SUPABASE_URL?.startsWith("/") ? ["wss:"] : []),
  ...(supabaseOrigin ? [supabaseOrigin, supabaseOrigin.replace(/^https:/, "wss:")] : []),
  ...(isDev ? ["ws:", "http://localhost:*"] : []),
];

const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  // Next.js injects small inline bootstrap scripts; 'unsafe-eval' is only needed by the dev compiler.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https://*.supabase.co${supabaseOrigin ? ` ${supabaseOrigin}` : ""}`,
  "font-src 'self' data:",
  `connect-src ${connectSources.join(" ")}`,
  `frame-src 'self' blob: data: https://*.supabase.co${supabaseOrigin ? ` ${supabaseOrigin}` : ""}`,
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  // HSTS is only meaningful (and only safe) over HTTPS in production.
  ...(isDev
    ? []
    : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]),
];

// Unified Next.js server: serves both UI pages and /api/* route handlers directly from one process.
const nextConfig: NextConfig = {
  turbopack: {
    root: import.meta.dirname,
  },
  ...(Object.keys(publicEnvFromRoot).length > 0 ? { env: publicEnvFromRoot } : {}),
  devIndicators: false,
  // Dev only: lets a phone or laptop on the same home or school Wi-Fi open http://<this PC>:3001. Has no effect in production.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  compress: true,
  poweredByHeader: false,
  images: {
    formats: ["image/webp"],
    qualities: [75, 90],
    minimumCacheTTL: 604800,
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [32, 48, 64, 96, 128, 256, 384],
  },
  experimental: {
    agentUpgrade: "security",
    optimizePackageImports: ["gsap", "@gsap/react", "motion", "@supabase/supabase-js"],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }] },
      {
        source: "/:file(.*\\.(?:webp|png|jpg|svg|woff2))",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }],
      },
    ];
  },
};

export default nextConfig;
