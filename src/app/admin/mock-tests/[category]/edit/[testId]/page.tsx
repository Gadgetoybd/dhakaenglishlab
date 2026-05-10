import AdminReadingDbManager from "@/components/admin-reading-db-manager";
import AdminChrome from "@/components/admin-chrome";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { buildAdminLiveOverview, getAdminSidebarListBundle } from "@/lib/admin-sidebar-overview";
import { isMockTestCategory, isMockTestCategoryLive } from "@/lib/mock-test-categories";
import { getSiteContent } from "@/lib/content-repository";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ category: string; testId: string }>;
};

export default async function AdminMockTestEditTestPage({ params }: PageProps) {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!verifyAdminSessionToken(token)) {
    redirect("/admin/login");
  }

  const { category: raw, testId } = await params;
  if (!isMockTestCategory(raw) || !isMockTestCategoryLive(raw)) {
    notFound();
  }

  const [content, bundle] = await Promise.all([
    getSiteContent().catch(() => null),
    getAdminSidebarListBundle(),
  ]);
  const liveOverview = buildAdminLiveOverview(content, bundle);

  return (
    <div className="flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-[#eef2f9] text-[#1b2559]">
      <AdminChrome activeNav="reading_db" liveOverview={liveOverview}>
        <div className="min-h-0 flex-1 overflow-y-auto py-4">
          <AdminReadingDbManager activeCategory={raw} focusedTestId={testId} />
        </div>
      </AdminChrome>
    </div>
  );
}
