import { DEFAULT_CONTENT } from "@/lib/default-content";
import { getSupabaseServerClient } from "@/lib/supabase-server";
import { getWritableFilePath } from "@/lib/writable-data-dir";
import type { SiteContent } from "@/lib/types";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";

type SiteContentRow = {
  id: number;
  content: SiteContent;
  updated_at: string;
};

const DEFAULT_ROW_ID = 1;
const LOCAL_CONTENT_FILE_PATH = getWritableFilePath("site-content.local.json");

async function readLocalSiteContent() {
  try {
    const raw = await readFile(LOCAL_CONTENT_FILE_PATH, "utf8");
    const parsed = JSON.parse(raw) as SiteContent;
    return { ...DEFAULT_CONTENT, ...parsed };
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

export async function getSiteContent(): Promise<SiteContent> {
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

    return { ...DEFAULT_CONTENT, ...data.content };
  } catch {
    // Keep local development working without Supabase.
    return await readLocalSiteContent();
  }
}

export async function saveSiteContent(content: SiteContent): Promise<SiteContent> {
  try {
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
  } catch {
    // Local fallback when Supabase is unavailable or placeholders are used.
    return await writeLocalSiteContent(content);
  }
}
