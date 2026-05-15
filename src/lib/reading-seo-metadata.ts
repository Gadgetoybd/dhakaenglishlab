import type { Metadata } from "next";
import { getReadingTestMetaByIdOrSlug } from "@/lib/reading-repository";
import { pageMetadata } from "@/lib/seo-text";

export async function metadataForReadingTestSession(
  testId: string,
  mode: "mock" | "practice"
): Promise<Metadata> {
  let testName = "IELTS Reading";
  try {
    const meta = await getReadingTestMetaByIdOrSlug(testId);
    if (meta?.title?.trim()) testName = meta.title.trim();
  } catch {
    // Supabase unavailable or invalid id
  }
  const title =
    mode === "mock" ? `${testName} | IELTS reading mock` : `${testName} | IELTS reading practice`;
  const description =
    mode === "mock"
      ? `Timed IELTS reading mock for "${testName}". MCQ, T/F/NG, gap fill, and more — online at Dhaka English Lab.`
      : `IELTS Academic Reading practice for "${testName}". Work through passages and questions with Dhaka English Lab.`;
  return pageMetadata(title, description);
}
