import ReadingTestPageClient from "@/components/reading-test-page-client";
import { canonicalMetadata } from "@/lib/canonical-metadata";
import { getSiteContent } from "@/lib/content-repository";
import { pageMetadata } from "@/lib/seo-text";
import { isStudentSessionActive } from "@/lib/student-session-server";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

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
  const studentLoggedIn = await isStudentSessionActive();
  if (searchParams) await searchParams;
  return <ReadingTestPageClient content={content} studentLoggedIn={studentLoggedIn} />;
}
