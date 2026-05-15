import Link from "next/link";
import AdminChrome from "@/components/admin-chrome";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { buildAdminLiveOverview, getAdminSidebarListBundle } from "@/lib/admin-sidebar-overview";
import {
  MOCK_TEST_CATEGORY_ADMIN_HELP,
  MOCK_TEST_CATEGORY_KEYS,
  MOCK_TEST_CATEGORY_LABELS,
  isMockTestCategoryLive,
} from "@/lib/mock-test-categories";
import { getSiteContent } from "@/lib/content-repository";
import { canonicalMetadata } from "@/lib/canonical-metadata";
import { adminPageMetadata } from "@/lib/seo-text";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return {
    ...(await canonicalMetadata("/admin/mock-tests")),
    ...adminPageMetadata(
      "Mock tests overview | Admin | Dhaka English Lab",
      "Admin hub for IELTS-style mock tests by skill: reading, listening, writing, and speaking — open the live builder."
    ),
  };
}

export default async function AdminMockTestsOverviewPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!verifyAdminSessionToken(token)) {
    redirect("/admin/login");
  }

  const [content, bundle] = await Promise.all([
    getSiteContent().catch(() => null),
    getAdminSidebarListBundle(),
  ]);
  const liveOverview = buildAdminLiveOverview(content, bundle);

  return (
    <div className="flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-[#eef2f9] text-[#1b2559]">
      <AdminChrome activeNav="reading_db" liveOverview={liveOverview}>
        <div className="mx-auto w-full max-w-3xl space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-[#1f2d57]">Mock test</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#4a5568]">
              Short overview of all four skills below. Reading is live today; the others will roll out over time. Use
              the left menu to jump to a section.
            </p>
          </div>

          <div className="space-y-4">
            {MOCK_TEST_CATEGORY_KEYS.map((key) => {
              const live = isMockTestCategoryLive(key);
              return (
                <article
                  key={key}
                  id={key}
                  className="scroll-mt-6 rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <h2 className="text-lg font-semibold text-[#1f2d57]">{MOCK_TEST_CATEGORY_LABELS[key]}</h2>
                    {live ? (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                        Live
                      </span>
                    ) : (
                      <span className="rounded-full bg-[#eef1f8] px-2.5 py-0.5 text-xs font-medium text-[#5c6b8a]">
                        Soon
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[#4a5568]">
                    {MOCK_TEST_CATEGORY_ADMIN_HELP[key]}
                  </p>
                  <div className="mt-4">
                    {live ? (
                      <div className="space-y-3">
                        {key === "reading" ? (
                          <ol className="list-decimal space-y-1 pl-5 text-sm text-[#4a5568]">
                            <li>Open the reading builder.</li>
                            <li>
                              Create a test and turn on <strong>Published on public mock test page</strong> (or edit an
                              existing test in Test settings).
                            </li>
                            <li>Add at least one passage and questions, then save.</li>
                          </ol>
                        ) : null}
                        <Link
                          href={`/admin/mock-tests/${key}`}
                          className="inline-flex rounded-full bg-[#1f2d57] px-5 py-2.5 text-sm font-semibold !text-white"
                        >
                          {key === "reading"
                            ? "Open reading builder — create & publish"
                            : "Open content builder"}
                        </Link>
                      </div>
                    ) : (
                      <p className="text-sm text-[#6e7b9a]">The builder will open here once it is ready.</p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </AdminChrome>
    </div>
  );
}
