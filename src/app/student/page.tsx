import StudentDashboardClient from "@/components/student-dashboard-client";
import { listAdmissionsByStudentEmail } from "@/lib/admission-repository";
import { getSiteContent } from "@/lib/content-repository";
import { listStudentMockTestAttempts } from "@/lib/mock-test-repository";
import { getStudentPublicProfileById } from "@/lib/student-repository";
import { STUDENT_SESSION_COOKIE, verifyStudentSessionToken } from "@/lib/student-auth";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function StudentPage() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(STUDENT_SESSION_COOKIE)?.value;
  const session = verifyStudentSessionToken(sessionToken);
  if (!session) {
    redirect("/student/login");
  }

  const student = await getStudentPublicProfileById(session.sid);
  if (!student) {
    redirect("/student/login");
  }

  const [content, admissions, attempts] = await Promise.all([
    getSiteContent(),
    listAdmissionsByStudentEmail(student.email).catch(() => []),
    listStudentMockTestAttempts(student.id).catch(() => []),
  ]);
  return <StudentDashboardClient content={content} student={student} admissions={admissions} attempts={attempts} />;
}
