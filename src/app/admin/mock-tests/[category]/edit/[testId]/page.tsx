import AdminReadingDbManager from "@/components/admin-reading-db-manager";
import AdminChrome from "@/components/admin-chrome";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { buildAdminLiveOverview, getAdminSidebarListBundle } from "@/lib/admin-sidebar-overview";
import { isMockTestCategory, isMockTestCategoryLive, MOCK_TEST_CATEGORY_LABELS } from "@/lib/mock-test-categories";
import { getSiteContent } from "@/lib/content-repository";
import { canonicalMetadata } from "@/lib/canonical-metadata";
import { adminPageMetadata } from "@/lib/seo-text";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ category: string; testId: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { category: raw, testId } = await params;
  const path = `/admin/mock-tests/${raw}/edit/${testId}`;
  if (!isMockTestCategory(raw) || !isMockTestCategoryLive(raw)) {
    return {
      ...(await canonicalMetadata(path)),
      ...adminPageMetadata("Edit mock test | Admin", "Edit IELTS-style mock test passages and questions."),
    };
  }
  const label = MOCK_TEST_CATEGORY_LABELS[raw];
  return {
    ...(await canonicalMetadata(path)),
    ...adminPageMetadata(
      `Edit test | ${label} | Admin`,
      `Edit reading mock test ${testId.slice(0, 8)}… Passages, questions, and publish settings for Dhaka English Lab.`
    ),
  };
}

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
