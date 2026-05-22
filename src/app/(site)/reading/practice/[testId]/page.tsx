import ReadingPracticeSessionClient from "@/components/reading-practice-session-client";
import { canonicalMetadata } from "@/lib/canonical-metadata";
import { metadataForReadingTestSession } from "@/lib/reading-seo-metadata";
import { isStudentSessionActive } from "@/lib/student-session-server";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ testId: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { testId } = await params;
  return {
    ...(await metadataForReadingTestSession(testId, "practice")),
    ...(await canonicalMetadata(`/reading/practice/${testId}`)),
  };
}

export default async function ReadingPracticeSessionPage({ params }: PageProps) {
  const { testId } = await params;
  const studentLoggedIn = await isStudentSessionActive();
  return <ReadingPracticeSessionClient testId={testId} studentLoggedIn={studentLoggedIn} />;
}
