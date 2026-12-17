export function resolveSupabaseUrl(
  configuredUrl: string,
  browserOrigin?: string,
  serverUrl?: string
): string {
  const url = configuredUrl.trim();
  if (!url.startsWith("/") || url.startsWith("//")) return url;
  if (browserOrigin) return new URL(url, browserOrigin).toString().replace(/\/$/, "");
  return serverUrl?.trim() || "";
}
