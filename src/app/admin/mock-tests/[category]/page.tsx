import Link from "next/link";
import AdminReadingDbManager from "@/components/admin-reading-db-manager";
import AdminChrome from "@/components/admin-chrome";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { buildAdminLiveOverview, getAdminSidebarListBundle } from "@/lib/admin-sidebar-overview";
import {
  isMockTestCategory,
  isMockTestCategoryLive,
  MOCK_TEST_CATEGORY_ADMIN_HELP,
  MOCK_TEST_CATEGORY_LABELS,
  MOCK_TEST_CATEGORIES_LIVE,
} from "@/lib/mock-test-categories";
import { getSiteContent } from "@/lib/content-repository";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ category: string }> };

export default async function AdminMockTestsCategoryPage({ params }: PageProps) {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!verifyAdminSessionToken(token)) {
    redirect("/admin/login");
  }

  const { category: raw } = await params;
  if (!isMockTestCategory(raw)) {
    notFound();
  }
  const [content, bundle] = await Promise.all([
    getSiteContent().catch(() => null),
    getAdminSidebarListBundle(),
  ]);
  const liveOverview = buildAdminLiveOverview(content, bundle);

  if (!isMockTestCategoryLive(raw)) {
    return (
      <div className="flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-[#eef2f9] text-[#1b2559]">
        <AdminChrome activeNav="reading_db" liveOverview={liveOverview}>
          <div className="mx-auto w-full max-w-2xl space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#6e7b9a]">Mock test</p>
              <h1 className="mt-1 text-2xl font-bold text-[#1f2d57]">{MOCK_TEST_CATEGORY_LABELS[raw]}</h1>
            </div>
            <div className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
              <p className="text-sm leading-relaxed text-[#4a5568]">{MOCK_TEST_CATEGORY_ADMIN_HELP[raw]}</p>
              <p className="mt-4 text-sm font-medium text-[#1f2d57]">The builder for this skill is not available yet.</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href={`/admin/mock-tests#${raw}`}
                  className="rounded-full border border-[#d8e2f5] bg-white px-4 py-2 text-sm font-medium text-[#1f2d57]"
                >
                  Back to overview
                </Link>
                <Link
                  href={`/admin/mock-tests/${MOCK_TEST_CATEGORIES_LIVE[0]}`}
                  className="rounded-full bg-[#1f2d57] px-4 py-2 text-sm font-semibold !text-white"
                >
                  {MOCK_TEST_CATEGORY_LABELS[MOCK_TEST_CATEGORIES_LIVE[0]]} builder
                </Link>
              </div>
            </div>
          </div>
        </AdminChrome>
      </div>
    );
  }

  return (
    <div className="flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-[#eef2f9] text-[#1b2559]">
      <AdminChrome activeNav="reading_db" liveOverview={liveOverview}>
        <AdminReadingDbManager activeCategory={raw} />
      </AdminChrome>
    </div>
  );
}
