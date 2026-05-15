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

/** Vercel deployment hostnames (`*.vercel.app`) — not your public custom domain. */
function isVercelAppHostname(hostname: string): boolean {
  return hostname.toLowerCase().endsWith(".vercel.app");
}

function originFromVercelUrlHost(host: string): string | null {
  const trimmed = host.trim();
  if (!trimmed || isLoopbackOrigin(trimmed)) {
    return null;
  }
  return stripTrailingSlash(`https://${trimmed}`);
}

async function originFromRequestHeaders(): Promise<string | null> {
  try {
    const h = await headers();
    const hostRaw =
      h.get("x-forwarded-host")?.split(",")[0]?.trim() || h.get("host")?.trim() || "";
    if (
      !hostRaw ||
      /^localhost(:\d+)?$/i.test(hostRaw) ||
      /^127\.0\.0\.1(:\d+)?$/i.test(hostRaw)
    ) {
      return null;
    }
    const protoRaw = h.get("x-forwarded-proto")?.split(",")[0]?.trim() || "";
    const proto =
      protoRaw === "http" || protoRaw === "https"
        ? protoRaw
        : hostRaw.includes("localhost")
          ? "http"
          : "https";
    return stripTrailingSlash(`${proto}://${hostRaw}`);
  } catch {
    return null;
  }
}

/**
 * Site origin without request context (emails, build-time sitemap when no Host).
 * Set `NEXT_PUBLIC_SITE_URL=https://www.dhakaenglishlab.com` on Vercel production.
 */
export function getPublicSiteOriginSync(): string {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (envUrl && !isLoopbackOrigin(envUrl)) {
    return stripTrailingSlash(envUrl);
  }

  const vercelOrigin = originFromVercelUrlHost(process.env.VERCEL_URL ?? "");
  if (vercelOrigin) {
    try {
      const host = new URL(vercelOrigin).hostname;
      if (!isVercelAppHostname(host)) {
        return vercelOrigin;
      }
    } catch {
      return vercelOrigin;
    }
  }

  if (vercelOrigin) {
    return vercelOrigin;
  }

  if (envUrl) {
    return stripTrailingSlash(envUrl);
  }

  return "http://localhost:3000";
}

/**
 * Canonical site origin (no path, no trailing slash) for metadataBase, OG URLs, sitemap.
 *
 * 1. `NEXT_PUBLIC_SITE_URL` when set and not localhost (set this on Vercel production).
 * 2. `x-forwarded-host` / `host` from the incoming request (e.g. www.dhakaenglishlab.com).
 * 3. `VERCEL_URL` only as a last resort (often `*.vercel.app` — wrong for SEO if used first).
 */
export async function getPublicSiteOrigin(): Promise<string> {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (envUrl && !isLoopbackOrigin(envUrl)) {
    return stripTrailingSlash(envUrl);
  }

  const fromRequest = await originFromRequestHeaders();
  if (fromRequest) {
    return fromRequest;
  }

  const vercelOrigin = originFromVercelUrlHost(process.env.VERCEL_URL ?? "");
  if (vercelOrigin) {
    return vercelOrigin;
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
