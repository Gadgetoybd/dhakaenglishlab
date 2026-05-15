import AdminChrome from "@/components/admin-chrome";
import AdminCourseLeadsManager from "@/components/admin-course-leads-manager";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { buildAdminLiveOverview, getAdminSidebarListBundle } from "@/lib/admin-sidebar-overview";
import { canonicalMetadata } from "@/lib/canonical-metadata";
import { getSiteContent } from "@/lib/content-repository";
import { listCourseLeads } from "@/lib/course-lead-repository";
import { adminPageMetadata } from "@/lib/seo-text";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return {
    ...(await canonicalMetadata("/admin/course-leads")),
    ...adminPageMetadata(
      "Course leads | Admin | Dhaka English Lab",
      "Review IELTS Reading landing inquiries, optional payments, and follow-up notes. Staff-only admin workspace."
    ),
  };
}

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
