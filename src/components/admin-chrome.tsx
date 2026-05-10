"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import type { LiveOverviewStats } from "@/lib/admin-sidebar-overview";
import {
  isMockTestCategoryLive,
  MOCK_TEST_CATEGORY_ADMIN_HINT,
  MOCK_TEST_CATEGORY_KEYS,
  MOCK_TEST_CATEGORY_LABELS,
} from "@/lib/mock-test-categories";

export type { LiveOverviewStats };

type AdminNavKey = "dashboard" | "reading_db" | "course_leads";

type DashboardView =
  | "dashboard"
  | "courses"
  | "live_courses"
  | "student_registrations"
  | "newsletter"
  | "admissions"
  | "settings";

const ADMIN_ACTIVE_VIEW_STORAGE_KEY = "admin_active_view";
const ADMIN_ACTIVE_COURSE_SUB_VIEW_STORAGE_KEY = "admin_active_course_sub_view";

type Props = {
  children: ReactNode;
  /** Highlights the current area in the sidebar / mobile chips. */
  activeNav: AdminNavKey;
  /** Optional Live Overview stats panel (rendered at the bottom of the sidebar). */
  liveOverview?: LiveOverviewStats;
};

export default function AdminChrome({ children, activeNav, liveOverview }: Props) {
  const router = useRouter();
  const pathname = usePathname() || "";

  const onLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  /** Navigate to the dashboard with a specific section selected (persisted via localStorage). */
  const goToDashboardView = (view: DashboardView, subView?: "reading") => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(ADMIN_ACTIVE_VIEW_STORAGE_KEY, view);
      if (subView) {
        window.localStorage.setItem(ADMIN_ACTIVE_COURSE_SUB_VIEW_STORAGE_KEY, subView);
      }
    }
    router.push("/admin");
  };

  const sidebarItem = (label: string, onClick: () => void, isActive: boolean) => (
    <button
      type="button"
      onClick={onClick}
      className={`block w-full cursor-pointer rounded-lg px-3 py-2 text-left transition ${
        isActive
          ? "bg-[#1b2949] font-semibold !text-white"
          : "!text-[#adc0e7] hover:bg-[#1a2745]"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      <aside className="hidden h-full min-h-0 w-72 shrink-0 overflow-y-auto overscroll-y-contain bg-[#111a31] px-5 py-6 text-[#dbe7ff] lg:block">
        <div className="mb-8 flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-[#5b7cfa] to-[#6f44f1] font-bold text-white">
            D
          </div>
          <div>
            <p className="text-lg font-bold text-white">Dhaka Admin</p>
            <p className="text-xs text-[#9db0d9]">Management Console</p>
          </div>
        </div>

        <p className="mb-3 text-[11px] uppercase tracking-[0.14em] text-[#8da2ce]">Menu</p>
        <nav className="space-y-2 text-sm">
          {sidebarItem(
            "Dashboard",
            () => goToDashboardView("dashboard"),
            activeNav === "dashboard"
          )}

          <div className="rounded-lg hover:bg-[#1a2745]">
            {sidebarItem("Course Manager", () => goToDashboardView("courses"), false)}
            <div className="mt-1 pl-3">
              <button
                type="button"
                onClick={() => goToDashboardView("courses", "reading")}
                className="block w-full cursor-pointer rounded-md px-2 py-1 text-left text-xs !text-[#9bb0dc] hover:bg-[#203152]"
              >
                Reading
              </button>
            </div>
          </div>

          {sidebarItem("Live Courses", () => goToDashboardView("live_courses"), false)}

          <div className="rounded-lg">
            <Link
              href="/admin/mock-tests"
              className={`block w-full rounded-lg px-3 py-2 text-left text-sm font-semibold transition ${
                pathname === "/admin/mock-tests"
                  ? "bg-[#1b2949] !text-white"
                  : "!text-[#dbe7ff] hover:bg-[#1a2745]"
              }`}
            >
              Mock test
            </Link>
            <p className="mt-1 px-3 text-[10px] leading-snug text-[#7a8eba]">
              Reading · Listening · Writing · Speaking — full details on overview
            </p>
            <div className="mt-2 ml-2 space-y-3 border-l border-[#2d3f68] pl-3">
              {MOCK_TEST_CATEGORY_KEYS.map((key) => {
                const hashHref = `/admin/mock-tests#${key}`;
                const builderHref = `/admin/mock-tests/${key}`;
                const onBuilder = pathname === builderHref;
                return (
                  <div key={key}>
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <Link
                        href={hashHref}
                        className="text-sm font-medium !text-[#c5d5f5] hover:underline"
                      >
                        {MOCK_TEST_CATEGORY_LABELS[key]}
                      </Link>
                      {isMockTestCategoryLive(key) ? (
                        <Link
                          href={builderHref}
                          className={`text-[11px] font-medium hover:underline ${
                            onBuilder ? "!text-[#9ae6c9]" : "!text-[#6eb89a]"
                          }`}
                        >
                          Builder
                        </Link>
                      ) : null}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-[#7a8eba]">
                      {MOCK_TEST_CATEGORY_ADMIN_HINT[key]}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <Link
            href="/admin/course-leads"
            className={`block w-full cursor-pointer rounded-lg px-3 py-2 text-left transition ${
              activeNav === "course_leads"
                ? "bg-[#1b2949] font-semibold !text-white"
                : "!text-[#adc0e7] hover:bg-[#1a2745]"
            }`}
          >
            Course Leads
          </Link>

          {sidebarItem(
            "Student Registrations",
            () => goToDashboardView("student_registrations"),
            false
          )}
          {sidebarItem(
            "Newsletter Subscribers",
            () => goToDashboardView("newsletter"),
            false
          )}
          {sidebarItem("Admissions", () => goToDashboardView("admissions"), false)}
          {sidebarItem("Settings", () => goToDashboardView("settings"), false)}
        </nav>

        {liveOverview ? (
          <div className="mt-8 rounded-xl border border-[#2a3f6d] bg-[#162544] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#91a8d8]">
              Live Overview
            </p>
            <div className="mt-3 space-y-2 text-sm text-[#dbe7ff]">
              <p>Skill Cards: {liveOverview.skillCards}</p>
              <p>Registered students: {liveOverview.registeredStudents}</p>
              <p>Newsletter emails: {liveOverview.newsletterEmails}</p>
              <p>Live courses: {liveOverview.liveCourses}</p>
              <p>Admissions: {liveOverview.admissions}</p>
              <p>Pending: {liveOverview.pending}</p>
              <p>Confirmed: {liveOverview.confirmed}</p>
            </div>
          </div>
        ) : null}
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header className="z-20 shrink-0 border-b border-[#dde5f5] bg-white/90 backdrop-blur">
          <div className="mx-auto flex w-full max-w-[1320px] flex-wrap items-center gap-3 px-4 py-3 md:flex-nowrap md:justify-between md:px-6 xl:px-8">
            <div className="flex w-full min-w-0 items-center rounded-xl border border-[#e1e7f5] bg-[#f8faff] px-3 md:max-w-md">
              <span className="text-[#8ea0c8]">⌕</span>
              <input
                className="w-full min-w-0 bg-transparent px-2 py-2.5 text-sm outline-none"
                placeholder="Type to search..."
                readOnly
                aria-label="Search (placeholder)"
              />
            </div>
            <div className="flex w-full flex-wrap items-center justify-end gap-2 md:ml-4 md:w-auto md:flex-nowrap">
              <button
                type="button"
                onClick={() => void onLogout()}
                className="cursor-pointer rounded-lg border border-[#d9e3f7] bg-white px-3 py-2 text-sm font-medium !text-[#1b2559]"
              >
                Logout
              </button>
              <Link
                href="/"
                className="rounded-lg border border-[#d9e3f7] bg-white px-3 py-2 text-sm font-medium !text-[#1b2559]"
              >
                View Site
              </Link>
              <Link
                href="/admin"
                className="rounded-lg border border-[#d9e3f7] bg-white px-3 py-2 text-sm font-medium !text-[#1b2559]"
              >
                Dashboard
              </Link>
              <Link
                href="/admin/mock-tests"
                className={`rounded-lg border px-3 py-2 text-sm font-medium ${
                  pathname.startsWith("/admin/mock-tests") && activeNav === "reading_db"
                    ? "border-[#1f2d57] bg-[#1f2d57] !text-white"
                    : "border-[#d9e3f7] bg-white !text-[#1b2559]"
                }`}
              >
                Mock test
              </Link>
              <Link
                href="/admin/course-leads"
                className={`rounded-lg border px-3 py-2 text-sm font-medium ${
                  activeNav === "course_leads"
                    ? "border-[#1f2d57] bg-[#1f2d57] !text-white"
                    : "border-[#d9e3f7] bg-white !text-[#1b2559]"
                }`}
              >
                Course Leads
              </Link>
            </div>
          </div>
        </header>

        <main className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-y-contain p-4 md:p-6">
          <section className="flex flex-wrap gap-2 lg:hidden">
            <Link
              href="/admin"
              className={`cursor-pointer rounded-full px-3 py-1.5 text-sm ${
                activeNav === "dashboard"
                  ? "bg-[#1f2d57] !text-white"
                  : "border border-[#d8e2f5] bg-white !text-[#1f2d57]"
              }`}
            >
              Dashboard
            </Link>
            <Link
              href="/admin/mock-tests"
              className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-sm ${
                pathname.startsWith("/admin/mock-tests")
                  ? "bg-[#1f2d57] !text-white"
                  : "border border-[#d8e2f5] bg-white !text-[#1f2d57]"
              }`}
            >
              Mock test
            </Link>
            <Link
              href="/admin/course-leads"
              className={`cursor-pointer rounded-full px-3 py-1.5 text-sm ${
                activeNav === "course_leads"
                  ? "bg-[#1f2d57] !text-white"
                  : "border border-[#d8e2f5] bg-white !text-[#1f2d57]"
              }`}
            >
              Course Leads
            </Link>
            <button
              type="button"
              onClick={() => goToDashboardView("courses", "reading")}
              className="cursor-pointer rounded-full border border-[#d8e2f5] bg-white px-3 py-1.5 text-sm !text-[#1f2d57]"
            >
              Course Manager
            </button>
            <button
              type="button"
              onClick={() => goToDashboardView("live_courses")}
              className="cursor-pointer rounded-full border border-[#d8e2f5] bg-white px-3 py-1.5 text-sm !text-[#1f2d57]"
            >
              Live Courses
            </button>
            <button
              type="button"
              onClick={() => goToDashboardView("student_registrations")}
              className="cursor-pointer rounded-full border border-[#d8e2f5] bg-white px-3 py-1.5 text-sm !text-[#1f2d57]"
            >
              Students
            </button>
            <button
              type="button"
              onClick={() => goToDashboardView("newsletter")}
              className="cursor-pointer rounded-full border border-[#d8e2f5] bg-white px-3 py-1.5 text-sm !text-[#1f2d57]"
            >
              Newsletter
            </button>
            <button
              type="button"
              onClick={() => goToDashboardView("admissions")}
              className="cursor-pointer rounded-full border border-[#d8e2f5] bg-white px-3 py-1.5 text-sm !text-[#1f2d57]"
            >
              Admissions
            </button>
            <button
              type="button"
              onClick={() => goToDashboardView("settings")}
              className="cursor-pointer rounded-full border border-[#d8e2f5] bg-white px-3 py-1.5 text-sm !text-[#1f2d57]"
            >
              Settings
            </button>
          </section>
          {children}
        </main>
      </div>
    </div>
  );
}
