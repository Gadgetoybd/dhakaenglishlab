import ReadingPracticeSessionClient from "@/components/reading-practice-session-client";
import { isStudentSessionActive } from "@/lib/student-session-server";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ testId: string }>;
};

export default async function ReadingPracticeSessionPage({ params }: PageProps) {
  const { testId } = await params;
  const studentLoggedIn = await isStudentSessionActive();
  return <ReadingPracticeSessionClient testId={testId} studentLoggedIn={studentLoggedIn} />;
}
