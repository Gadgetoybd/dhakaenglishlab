import MockTestCatalogClient from "@/components/mock-test-catalog-client";
import { getSiteContent } from "@/lib/content-repository";
import { listPublishedMockTests, listStudentMockTestAttempts } from "@/lib/mock-test-repository";
import { STUDENT_SESSION_COOKIE, verifyStudentSessionToken } from "@/lib/student-auth";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

export default async function MockTestsPage() {
  const [tests, content] = await Promise.all([listPublishedMockTests(), getSiteContent()]);
  const cookieStore = await cookies();
  const token = cookieStore.get(STUDENT_SESSION_COOKIE)?.value;
  const session = verifyStudentSessionToken(token);
  const studentAttempts = session ? await listStudentMockTestAttempts(session.sid) : [];
  return (
    <MockTestCatalogClient
      tests={tests}
      content={content}
      studentLoggedIn={Boolean(session)}
      studentAttempts={studentAttempts}
    />
  );
}
