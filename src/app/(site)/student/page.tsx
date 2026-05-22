import StudentDashboardClient from "@/components/student-dashboard-client";
import { listAdmissionsByStudentEmail } from "@/lib/admission-repository";
import { canonicalMetadata } from "@/lib/canonical-metadata";
import { getSiteContent } from "@/lib/content-repository";
import { listStudentInProgressMockTests, listStudentMockSubmissions } from "@/lib/reading-repository";
import { adminPageMetadata } from "@/lib/seo-text";
import { getStudentPublicProfileById } from "@/lib/student-repository";
import { STUDENT_SESSION_COOKIE, verifyStudentSessionToken } from "@/lib/student-auth";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return {
    ...(await canonicalMetadata("/student")),
    ...adminPageMetadata(
      "Student dashboard | Dhaka English Lab",
      "Signed-in students: view admissions, reading mock attempts, and in-progress tests. Login required."
    ),
  };
}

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

  const [content, admissions, mockSubmissions, mockInProgress] = await Promise.all([
    getSiteContent(),
    listAdmissionsByStudentEmail(student.email).catch(() => []),
    listStudentMockSubmissions(student.id).catch(() => []),
    listStudentInProgressMockTests(student.id).catch(() => []),
  ]);
  return (
    <StudentDashboardClient
      content={content}
      student={student}
      admissions={admissions}
      mockSubmissions={mockSubmissions}
      mockInProgress={mockInProgress}
    />
  );
}
