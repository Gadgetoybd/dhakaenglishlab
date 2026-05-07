import ReadingTestPageClient from "@/components/reading-test-page-client";
import { getSiteContent } from "@/lib/content-repository";
import { isStudentSessionActive } from "@/lib/student-session-server";

export const dynamic = "force-dynamic";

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
