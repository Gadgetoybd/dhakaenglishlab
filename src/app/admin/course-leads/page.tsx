import AdminChrome from "@/components/admin-chrome";
import AdminCourseLeadsManager from "@/components/admin-course-leads-manager";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { buildAdminLiveOverview, getAdminSidebarListBundle } from "@/lib/admin-sidebar-overview";
import { getSiteContent } from "@/lib/content-repository";
import { listCourseLeads } from "@/lib/course-lead-repository";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function AdminCourseLeadsPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!verifyAdminSessionToken(token)) {
    redirect("/admin/login");
  }

  const [leads, content, bundle] = await Promise.all([
    listCourseLeads().catch(() => []),
    getSiteContent().catch(() => null),
    getAdminSidebarListBundle(),
  ]);
  const liveOverview = buildAdminLiveOverview(content, bundle);

  return (
    <div className="flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-[#eef2f9] text-[#1b2559]">
      <AdminChrome activeNav="course_leads" liveOverview={liveOverview}>
        <AdminCourseLeadsManager initialLeads={leads} />
      </AdminChrome>
    </div>
  );
}
