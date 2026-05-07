import AdminChrome, { type LiveOverviewStats } from "@/components/admin-chrome";
import AdminMockTestsManager from "@/components/admin-mock-tests-manager";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { listAdmissions } from "@/lib/admission-repository";
import { getSiteContent } from "@/lib/content-repository";
import { listAllLiveCourses } from "@/lib/live-course-repository";
import { listAllMockTests } from "@/lib/mock-test-repository";
import { listNewsletterSubscriptions } from "@/lib/newsletter-repository";
import { listStudentRegistrations } from "@/lib/student-repository";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function AdminMockTestsPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!verifyAdminSessionToken(token)) {
    redirect("/admin/login");
  }

  const [tests, content, students, newsletters, liveCourses, admissions] = await Promise.all([
    listAllMockTests(),
    getSiteContent().catch(() => null),
    listStudentRegistrations().catch(() => []),
    listNewsletterSubscriptions().catch(() => []),
    listAllLiveCourses().catch(() => []),
    listAdmissions().catch(() => []),
  ]);

  const skillCards = (content?.skillTracks || []).filter((item) => item.trim()).length;
  const pending = admissions.filter((a) => a.status === "payment_submitted").length;
  const confirmed = admissions.filter((a) => a.status === "admission_confirmed").length;

  const liveOverview: LiveOverviewStats = {
    skillCards,
    registeredStudents: students.length,
    newsletterEmails: newsletters.length,
    liveCourses: liveCourses.length,
    admissions: admissions.length,
    pending,
    confirmed,
  };

  return (
    <div className="flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-[#eef2f9] text-[#1b2559]">
      <AdminChrome activeNav="mock_tests" liveOverview={liveOverview}>
        <AdminMockTestsManager initialTests={tests} />
      </AdminChrome>
    </div>
  );
}
