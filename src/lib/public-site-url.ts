import { headers } from "next/headers";

function stripTrailingSlash(url: string): string {
  return url.replace(/\/$/, "");
}

function isLoopbackOrigin(url: string): boolean {
  try {
    const u = new URL(url.includes("://") ? url : `https://${url}`);
    const h = u.hostname.toLowerCase();
    return h === "localhost" || h === "127.0.0.1" || h === "0.0.0.0";
  } catch {
    return false;
  }
}

/**
 * Site origin without request context (emails, background jobs). Same priority as
 * {@link getPublicSiteOrigin} minus `Host` headers — uses env + `VERCEL_URL` only.
 */
export function getPublicSiteOriginSync(): string {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (envUrl && !isLoopbackOrigin(envUrl)) {
    return stripTrailingSlash(envUrl);
  }

  const vercelHost = process.env.VERCEL_URL?.trim();
  if (vercelHost && !isLoopbackOrigin(vercelHost)) {
    return stripTrailingSlash(`https://${vercelHost}`);
  }

  if (envUrl) {
    return stripTrailingSlash(envUrl);
  }

  return "http://localhost:3000";
}

/**
 * Canonical site origin (no path, no trailing slash) for metadataBase, OG URLs, sitemap.
 *
 * 1. `NEXT_PUBLIC_SITE_URL` when set and not localhost (explicit production URL).
 * 2. `VERCEL_URL` → `https://…` on Vercel when env site URL missing/wrong.
 * 3. `x-forwarded-host` / `host` from the incoming request (live domain at runtime).
 * 4. Same as {@link getPublicSiteOriginSync} (loopback env or localhost fallback).
 */
export async function getPublicSiteOrigin(): Promise<string> {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (envUrl && !isLoopbackOrigin(envUrl)) {
    return stripTrailingSlash(envUrl);
  }

  const vercelHost = process.env.VERCEL_URL?.trim();
  if (vercelHost && !isLoopbackOrigin(vercelHost)) {
    return stripTrailingSlash(`https://${vercelHost}`);
  }

  try {
    const h = await headers();
    const hostRaw =
      h.get("x-forwarded-host")?.split(",")[0]?.trim() || h.get("host")?.trim() || "";
    if (hostRaw && !/^localhost(:\d+)?$/i.test(hostRaw) && !/^127\.0\.0\.1(:\d+)?$/i.test(hostRaw)) {
      const protoRaw = h.get("x-forwarded-proto")?.split(",")[0]?.trim() || "";
      const proto =
        protoRaw === "http" || protoRaw === "https"
          ? protoRaw
          : hostRaw.includes("localhost")
            ? "http"
            : "https";
      return stripTrailingSlash(`${proto}://${hostRaw}`);
    }
  } catch {
    // No request context — fall through.
  }

  return getPublicSiteOriginSync();
}

/** Resolve a root-relative or absolute asset path to an absolute URL for OG / Twitter. */
export function absoluteAssetUrl(origin: string, pathOrUrl: string): string {
  const raw = pathOrUrl.trim();
  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    return raw;
  }
  const base = stripTrailingSlash(origin);
  const path = raw.startsWith("/") ? raw : `/${raw}`;
  return `${base}${path}`;
}
