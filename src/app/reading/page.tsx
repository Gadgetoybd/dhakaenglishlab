import ReadingPageClient from "@/components/reading-page-client";
import { canonicalMetadata } from "@/lib/canonical-metadata";
import { getSiteContent } from "@/lib/content-repository";
import { pageMetadata } from "@/lib/seo-text";
import { isStudentSessionActive } from "@/lib/student-session-server";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return {
    ...(await canonicalMetadata("/reading")),
    ...pageMetadata(
      "IELTS reading hub | Dhaka English Lab",
      "IELTS Academic Reading resources: PDF tests, practice sessions, and tips to improve speed and accuracy before exam day."
    ),
  };
}

export default async function ReadingPage() {
  const content = await getSiteContent();
  const studentLoggedIn = await isStudentSessionActive();
  return <ReadingPageClient content={content} studentLoggedIn={studentLoggedIn} />;
}
