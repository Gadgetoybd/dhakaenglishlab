import type { Metadata } from "next";
import { getPublicSiteOrigin } from "@/lib/public-site-url";

/**
 * `alternates.canonical` for the current public URL (uses live host / env).
 * @param path Site path starting with `/`, e.g. `/admission` or `/mock-tests/abc`. Use `/` for home.
 */
export async function canonicalMetadata(path: string): Promise<Metadata> {
  const origin = await getPublicSiteOrigin();
  const base = origin.replace(/\/$/, "");
  const normalized =
    path === "" || path === "/" ? "/" : path.startsWith("/") ? path : `/${path}`;
  const canonical = new URL(normalized, `${base}/`).href;
  return { alternates: { canonical } };
}
