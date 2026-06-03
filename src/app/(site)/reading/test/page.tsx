import ReadingTestPageClient from "@/components/reading-test-page-client";
import { canonicalMetadata } from "@/lib/canonical-metadata";
import { getSiteContent } from "@/lib/content-repository";
import { pageMetadata } from "@/lib/seo-text";
import type { Metadata } from "next";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return {
    ...(await canonicalMetadata("/reading/test")),
    ...pageMetadata(
      "IELTS reading PDF test | Dhaka English Lab",
      "Open Cambridge-style IELTS reading PDFs and practice at your pace. Ideal for learners building familiarity with real exam layout."
    ),
  };
}

type ReadingTestPageProps = {
  searchParams?: Promise<{
    testId?: string;
  }>;
};

export default async function ReadingTestPage({ searchParams }: ReadingTestPageProps) {
  const content = await getSiteContent();
  if (searchParams) await searchParams;
  return <ReadingTestPageClient content={content} />;
}
