import ReadingPracticeSessionClient from "@/components/reading-practice-session-client";
import { isStudentSessionActive } from "@/lib/student-session-server";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ testId: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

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
