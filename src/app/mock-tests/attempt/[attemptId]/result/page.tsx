import MockTestResultClient from "@/components/mock-test-result-client";
import { getSiteContent } from "@/lib/content-repository";
import { getMockTestAttemptById, getMockTestByIdOrSlug } from "@/lib/mock-test-repository";
import { STUDENT_SESSION_COOKIE, verifyStudentSessionToken } from "@/lib/student-auth";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ attemptId: string }>;
};

export default async function MockTestResultPage({ params }: Props) {
  const cookieStore = await cookies();
  const token = cookieStore.get(STUDENT_SESSION_COOKIE)?.value;
  const session = verifyStudentSessionToken(token);
  if (!session) {
    redirect("/student/login");
  }

  const { attemptId } = await params;
  const attempt = await getMockTestAttemptById(attemptId);
  if (!attempt || attempt.studentId !== session.sid) {
    notFound();
  }
  const [test, content] = await Promise.all([getMockTestByIdOrSlug(attempt.testId), getSiteContent()]);
  return <MockTestResultClient attempt={attempt} test={test || null} content={content} />;
}
