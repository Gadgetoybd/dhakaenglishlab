import MockTestAttemptClient from "@/components/mock-test-attempt-client";
import MockTestPreviewClient from "@/components/mock-test-preview-client";
import { getSiteContent } from "@/lib/content-repository";
import { getMockTestByIdOrSlug } from "@/lib/mock-test-repository";
import { STUDENT_SESSION_COOKIE, verifyStudentSessionToken } from "@/lib/student-auth";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function MockTestAttemptPage({ params }: Props) {
  const cookieStore = await cookies();
  const token = cookieStore.get(STUDENT_SESSION_COOKIE)?.value;
  const session = verifyStudentSessionToken(token);

  const { id } = await params;
  const [test, content] = await Promise.all([getMockTestByIdOrSlug(id), getSiteContent()]);
  if (!test || !test.isPublished) {
    notFound();
  }
  if (!session) {
    return <MockTestPreviewClient test={test} content={content} />;
  }
  return <MockTestAttemptClient test={test} content={content} />;
}
