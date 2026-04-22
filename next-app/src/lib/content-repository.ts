import { DEFAULT_CONTENT } from "@/lib/default-content";
import { getSupabaseServerClient } from "@/lib/supabase-server";
import type { SiteContent } from "@/lib/types";

type SiteContentRow = {
  id: number;
  content: SiteContent;
  updated_at: string;
};

const DEFAULT_ROW_ID = 1;

export async function getSiteContent(): Promise<SiteContent> {
  try {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("site_content")
      .select("content")
      .eq("id", DEFAULT_ROW_ID)
      .single<Pick<SiteContentRow, "content">>();

    if (error || !data?.content) {
      return DEFAULT_CONTENT;
    }

    return { ...DEFAULT_CONTENT, ...data.content };
  } catch {
    // Keep the site working even if env vars or DB is not ready.
    return DEFAULT_CONTENT;
  }
}

export async function saveSiteContent(content: SiteContent): Promise<SiteContent> {
  const supabase = getSupabaseServerClient();
  const payload = {
    id: DEFAULT_ROW_ID,
    content,
  };

  const { data, error } = await supabase
    .from("site_content")
    .upsert(payload)
    .select("content")
    .single<Pick<SiteContentRow, "content">>();

  if (error || !data?.content) {
    throw new Error(error?.message || "Failed to save site content.");
  }

  return data.content;
}
