import ReadingPracticeSessionClient from "@/components/reading-practice-session-client";
import { canonicalMetadata } from "@/lib/canonical-metadata";
import { metadataForReadingTestSession } from "@/lib/reading-seo-metadata";
import { isStudentSessionActive } from "@/lib/student-session-server";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ testId: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { testId } = await params;
  return {
    ...(await metadataForReadingTestSession(testId, "mock")),
    ...(await canonicalMetadata(`/mock-tests/${testId}`)),
  };
}

export default async function MockTestSessionPage({ params, searchParams }: PageProps) {
  const { testId } = await params;
  const sp = (await searchParams) ?? {};
  const viewRaw = sp.view;
  const view = typeof viewRaw === "string" ? viewRaw : Array.isArray(viewRaw) ? viewRaw[0] : undefined;
  const studentLoggedIn = await isStudentSessionActive();
  const openResultView = Boolean(studentLoggedIn && view === "result");
  return (
    <ReadingPracticeSessionClient
      testId={testId}
      studentLoggedIn={studentLoggedIn}
      listBasePath="/mock-tests"
      openResultView={openResultView}
    />
  );
}
