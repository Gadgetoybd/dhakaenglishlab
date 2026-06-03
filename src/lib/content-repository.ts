import { DEFAULT_CONTENT } from "@/lib/default-content";
import { getSupabaseServerClient } from "@/lib/supabase-server";
import { getWritableFilePath } from "@/lib/writable-data-dir";
import type { PaymentMethod, SiteContent } from "@/lib/types";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";

/** Invalidate via `revalidateTag("site-content")` after admin saves (see api/content). */
export const SITE_CONTENT_CACHE_TAG = "site-content";

type SiteContentRow = {
  id: number;
  content: SiteContent;
  updated_at: string;
};

const DEFAULT_ROW_ID = 1;
const LOCAL_CONTENT_FILE_PATH = getWritableFilePath("site-content.local.json");

function normalizeAnalyticsSettings(
  partial: Partial<SiteContent["analytics"]> | undefined
): SiteContent["analytics"] {
  const merged = { ...DEFAULT_CONTENT.analytics, ...partial };
  const gtmCandidate = merged.googleTagManagerId.trim().toUpperCase();
  const googleTagManagerId =
    /^GTM-[A-Z0-9]+$/.test(gtmCandidate) ? gtmCandidate : "";
  const adsCandidate = merged.googleAdsTagId.trim().toUpperCase();
  const googleAdsTagId = /^AW-\d+$/.test(adsCandidate) ? adsCandidate : "";
  const labelCandidate = merged.googleAdsLeadConversionLabel.trim();
  const googleAdsLeadConversionLabel = /^[A-Za-z0-9_-]+$/.test(labelCandidate)
    ? labelCandidate
    : "";
  const verifCandidate = merged.googleSiteVerification.trim();
  const googleSiteVerification = /^[\w-]+$/.test(verifCandidate) ? verifCandidate : "";
  return {
    googleTagManagerId,
    googleAdsTagId,
    googleAdsLeadConversionLabel,
    googleSiteVerification,
  };
}

const PAYMENT_METHODS: PaymentMethod[] = ["bkash", "nagad", "upay", "rocket"];

function normalizeAdmission(raw: SiteContent["admission"] | undefined): SiteContent["admission"] {
  const base = DEFAULT_CONTENT.admission.paymentGuide;
  const partial = raw?.paymentGuide;
  const paymentGuide = { ...base };
  for (const m of PAYMENT_METHODS) {
    const row = partial?.[m];
    paymentGuide[m] = {
      title: (row?.title ?? base[m].title).trim() || base[m].title,
      account: (row?.account ?? base[m].account).trim() || base[m].account,
    };
  }
  return { paymentGuide };
}

/** Strip legacy keys removed from `SiteContent` so old JSON files / DB rows stay valid. */
function normalizeSiteContent(raw: SiteContent): SiteContent {
  const clone = { ...raw } as SiteContent & { mockTests?: unknown };
  delete clone.mockTests;
  clone.analytics = normalizeAnalyticsSettings(raw.analytics);
  clone.admission = normalizeAdmission(raw.admission);
  clone.hero = {
    ...DEFAULT_CONTENT.hero,
    ...(raw.hero ?? {}),
    focusTitle: DEFAULT_CONTENT.hero.focusTitle,
    focusItems: DEFAULT_CONTENT.hero.focusItems,
    focusLink: DEFAULT_CONTENT.hero.focusLink,
  };
  return clone;
}

async function readLocalSiteContent() {
  try {
    const raw = await readFile(LOCAL_CONTENT_FILE_PATH, "utf8");
    const parsed = JSON.parse(raw) as SiteContent;
    return normalizeSiteContent({ ...DEFAULT_CONTENT, ...parsed });
  } catch {
    return DEFAULT_CONTENT;
  }
}

async function writeLocalSiteContent(content: SiteContent) {
  try {
    await mkdir(path.dirname(LOCAL_CONTENT_FILE_PATH), { recursive: true });
    await writeFile(LOCAL_CONTENT_FILE_PATH, JSON.stringify(content, null, 2), "utf8");
  } catch (err) {
    console.warn("[content-repository] local persistence skipped:", err);
  }
  return content;
}

async function loadSiteContentOnce(): Promise<SiteContent> {
  try {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("site_content")
      .select("content")
      .eq("id", DEFAULT_ROW_ID)
      .single<Pick<SiteContentRow, "content">>();

    if (error || !data?.content) {
      return await readLocalSiteContent();
    }

    return normalizeSiteContent({ ...DEFAULT_CONTENT, ...data.content });
  } catch {
    // Keep local development working without Supabase.
    return await readLocalSiteContent();
  }
}

const getSiteContentCrossRequest = unstable_cache(loadSiteContentOnce, ["site-content-row"], {
  revalidate: 60,
  tags: [SITE_CONTENT_CACHE_TAG],
});

/**
 * Site JSON from DB (or local fallback). React `cache()` dedupes multiple calls in one request
 * (e.g. root `generateMetadata` + page). In production, `unstable_cache` avoids hitting Supabase on every navigation.
 */
export const getSiteContent = cache(async (): Promise<SiteContent> => {
  if (process.env.NODE_ENV === "development") {
    return loadSiteContentOnce();
  }
  return getSiteContentCrossRequest();
});

export async function saveSiteContent(content: SiteContent): Promise<SiteContent> {
  const normalized = normalizeSiteContent(content);
  try {
    const supabase = getSupabaseServerClient();
    const payload = {
      id: DEFAULT_ROW_ID,
      content: normalized,
    };

    const { data, error } = await supabase
      .from("site_content")
      .upsert(payload)
      .select("content")
      .single<Pick<SiteContentRow, "content">>();

    if (error || !data?.content) {
      throw new Error(error?.message || "Failed to save site content.");
    }

    return normalizeSiteContent(data.content);
  } catch {
    // Local fallback when Supabase is unavailable or placeholders are used.
    return await writeLocalSiteContent(normalized);
  }
}
