import { listAdmissions } from "@/lib/admission-repository";
import { listAllLiveCourses } from "@/lib/live-course-repository";
import { listNewsletterSubscriptions } from "@/lib/newsletter-repository";
import { listStudentRegistrations } from "@/lib/student-repository";
import type { SiteContent } from "@/lib/types";
import { unstable_cache } from "next/cache";
import { cache } from "react";

/** Invalidate after mutations that change admin sidebar counts (students, newsletter, courses, admissions). */
export const ADMIN_OVERVIEW_CACHE_TAG = "admin-sidebar-overview";

/** Sidebar “Live overview” counts (shared by AdminChrome). */
export type LiveOverviewStats = {
  skillCards: number;
  registeredStudents: number;
  newsletterEmails: number;
  liveCourses: number;
  admissions: number;
  pending: number;
  confirmed: number;
};

export type AdminSidebarListBundle = {
  students: Awaited<ReturnType<typeof listStudentRegistrations>>;
  newsletters: Awaited<ReturnType<typeof listNewsletterSubscriptions>>;
  liveCourses: Awaited<ReturnType<typeof listAllLiveCourses>>;
  admissions: Awaited<ReturnType<typeof listAdmissions>>;
};

async function loadAdminSidebarListBundle(): Promise<AdminSidebarListBundle> {
  const [students, newsletters, liveCourses, admissions] = await Promise.all([
    listStudentRegistrations().catch(() => []),
    listNewsletterSubscriptions().catch(() => []),
    listAllLiveCourses().catch(() => []),
    listAdmissions().catch(() => []),
  ]);
  return { students, newsletters, liveCourses, admissions };
}

const getAdminSidebarListBundleCrossRequest = unstable_cache(loadAdminSidebarListBundle, ["admin-sidebar-lists-v1"], {
  revalidate: 45,
  tags: [ADMIN_OVERVIEW_CACHE_TAG],
});

/**
 * One cached bundle for AdminChrome sidebar stats (4 queries in parallel).
 * React `cache()` dedupes within a request; in production `unstable_cache` skips repeat work across navigations.
 */
export const getAdminSidebarListBundle = cache(async (): Promise<AdminSidebarListBundle> => {
  if (process.env.NODE_ENV === "development") {
    return loadAdminSidebarListBundle();
  }
  return getAdminSidebarListBundleCrossRequest();
});

export function buildAdminLiveOverview(content: SiteContent | null, bundle: AdminSidebarListBundle): LiveOverviewStats {
  const skillCards = (content?.skillTracks || []).filter((item) => item.trim()).length;
  const pending = bundle.admissions.filter((a) => a.status === "payment_submitted").length;
  const confirmed = bundle.admissions.filter((a) => a.status === "admission_confirmed").length;
  return {
    skillCards,
    registeredStudents: bundle.students.length,
    newsletterEmails: bundle.newsletters.length,
    liveCourses: bundle.liveCourses.length,
    admissions: bundle.admissions.length,
    pending,
    confirmed,
  };
}
