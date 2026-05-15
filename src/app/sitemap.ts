import type { MetadataRoute } from "next";
import { getSiteContent } from "@/lib/content-repository";
import { getPublicSiteOrigin } from "@/lib/public-site-url";
import { listPublishedReadingTests } from "@/lib/reading-repository";

/** Regenerate periodically so new published tests appear without redeploying. */
export const revalidate = 3600;

async function siteBase(): Promise<string> {
  return getPublicSiteOrigin();
}

function toAbsolute(base: string, path: string): string {
  const b = base.replace(/\/$/, "");
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${b}${p}`;
}

type StaticRoute = {
  path: string;
  priority: number;
  changeFrequency: NonNullable<MetadataRoute.Sitemap[0]["changeFrequency"]>;
};

const STATIC_ROUTES: StaticRoute[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/mock-tests", priority: 0.9, changeFrequency: "weekly" },
  { path: "/admission", priority: 0.9, changeFrequency: "monthly" },
  { path: "/reading", priority: 0.8, changeFrequency: "weekly" },
  { path: "/reading/test", priority: 0.8, changeFrequency: "weekly" },
  { path: "/reading/practice", priority: 0.8, changeFrequency: "weekly" },
  { path: "/ielts-reading-admission", priority: 0.85, changeFrequency: "monthly" },
  { path: "/student/login", priority: 0.4, changeFrequency: "yearly" },
  { path: "/student/register", priority: 0.5, changeFrequency: "yearly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const base = await siteBase();

  const entries: MetadataRoute.Sitemap = STATIC_ROUTES.map(
    ({ path, priority, changeFrequency }) => ({
      url: toAbsolute(base, path),
      lastModified: now,
      changeFrequency,
      priority,
    })
  );

  const testIds = new Set<string>();

  try {
    const published = await listPublishedReadingTests();
    for (const t of published) {
      if (t.id) testIds.add(t.id);
    }
  } catch {
    // e.g. Supabase not configured locally
  }

  try {
    const content = await getSiteContent();
    for (const t of content.reading?.tests || []) {
      if (t.id) testIds.add(t.id);
    }
    const activeId = content.reading?.activeTestId;
    if (activeId) testIds.add(activeId);
  } catch {
    // ignore
  }

  for (const id of testIds) {
    const segment = encodeURIComponent(id);
    entries.push(
      {
        url: toAbsolute(base, `/mock-tests/${segment}`),
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.7,
      },
      {
        url: toAbsolute(base, `/reading/practice/${segment}`),
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.65,
      }
    );
  }

  return entries;
}
