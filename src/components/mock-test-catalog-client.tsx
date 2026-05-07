"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import SiteFooter from "@/components/site-footer";
import SiteHeader from "@/components/site-header";
import { getHeaderLinks } from "@/lib/site-navigation";
import type { MockTestAttempt, MockTestDefinition, SiteContent } from "@/lib/types";

type Props = {
  tests: MockTestDefinition[];
  content: SiteContent;
  studentLoggedIn?: boolean;
  studentAttempts?: MockTestAttempt[];
};

function formatDuration(totalMinutes: number) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours <= 0) return `${minutes} min`;
  if (minutes <= 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

const submittedAtFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});

function formatSubmittedAt(iso: string) {
  return submittedAtFormatter.format(new Date(iso));
}

type AttemptSummary = {
  inProgress: MockTestAttempt | null;
  bestSubmitted: MockTestAttempt | null;
  latestSubmitted: MockTestAttempt | null;
  totalAttempts: number;
};

function summariseAttemptsForTest(testId: string, attempts: MockTestAttempt[]): AttemptSummary {
  const forTest = attempts.filter((a) => a.testId === testId);
  const submitted = forTest.filter((a) => a.status !== "in_progress");
  const inProgress = forTest.find((a) => a.status === "in_progress" && new Date(a.expiresAt).getTime() > Date.now());
  const best = submitted.reduce<MockTestAttempt | null>((acc, item) => {
    const score = item.totalEarnedMarks ?? 0;
    if (!acc || score > (acc.totalEarnedMarks ?? 0)) return item;
    return acc;
  }, null);
  const latest = submitted.reduce<MockTestAttempt | null>((acc, item) => {
    if (!acc || new Date(item.submittedAt || item.updatedAt).getTime() > new Date(acc.submittedAt || acc.updatedAt).getTime()) {
      return item;
    }
    return acc;
  }, null);
  return {
    inProgress: inProgress || null,
    bestSubmitted: best,
    latestSubmitted: latest,
    totalAttempts: forTest.length,
  };
}

export default function MockTestCatalogClient({
  tests,
  content,
  studentLoggedIn = false,
  studentAttempts = [],
}: Props) {
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("del-theme") === "dark";
  });

  useEffect(() => {
    document.body.classList.toggle("dark", isDark);
  }, [isDark]);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    document.body.classList.toggle("dark", nextDark);
    localStorage.setItem("del-theme", nextDark ? "dark" : "light");
  };

  const mapQuickLinkHref = (href: string) => (href.startsWith("#") ? `/${href}` : href);
  const onStudentLogout = async () => {
    await fetch("/api/student/logout", { method: "POST" });
    window.location.href = "/";
  };

  const published = useMemo(() => tests.filter((item) => item.isPublished), [tests]);

  const handleStartOrRetake = (testId: string, hasSubmitted: boolean) => {
    if (hasSubmitted) {
      const ok = window.confirm(
        "আপনি এই test আগে দিয়েছেন। নতুন attempt শুরু করবেন? পুরোনো result আপনার history-তে থাকবে।"
      );
      if (!ok) return;
    }
    window.location.href = `/mock-tests/${encodeURIComponent(testId)}`;
  };

  return (
    <>
      <SiteHeader
        logoHref="/"
        links={getHeaderLinks({ includeReading: true, studentLoggedIn })}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onStudentLogout={studentLoggedIn ? onStudentLogout : undefined}
      />
      <div className="min-h-screen bg-[#eef2f9] p-4 md:p-6">
        <div className="mx-auto max-w-5xl space-y-4">
          <div className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
            <p className="text-xs uppercase tracking-[0.12em] text-[#6e7b9a]">Timed Exam Mode</p>
            <h1 className="text-2xl font-bold text-[#1f2d57]">IELTS Mock Tests</h1>
            <p className="mt-2 text-sm text-[#5f739b]">
              Start full-length mock tests. Timer runs automatically and submissions are scored where possible.
              আপনি যতবার চান retake দিতে পারবেন।
            </p>
          </div>

          {published.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[#d8e2f5] bg-white p-6 text-sm text-[#6e7b9a]">
              No mock tests are published yet.
            </p>
          ) : (
            <div className="grid gap-4">
              {published.map((test) => {
                const summary = summariseAttemptsForTest(test.id, studentAttempts);
                const hasSubmitted = Boolean(summary.latestSubmitted);
                const showInProgress = Boolean(summary.inProgress);
                return (
                  <article key={test.id} className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h2 className="text-lg font-semibold text-[#1f2d57]">{test.title}</h2>
                        <p className="mt-1 text-sm text-[#5f739b]">
                          {test.description || "No description provided."}
                        </p>
                        <p className="mt-2 text-sm text-[#34496f]">
                          Duration: {formatDuration(test.totalDurationMinutes)} · Stages:{" "}
                          {test.sections.length}
                        </p>

                        {studentLoggedIn && hasSubmitted ? (
                          <div className="mt-3 flex flex-wrap gap-2 rounded-xl bg-[#f3f6fc] p-3 text-xs text-[#334164]">
                            <span className="rounded-full bg-white px-2 py-1 font-semibold">
                              Attempts: {summary.totalAttempts}
                            </span>
                            {summary.bestSubmitted ? (
                              <span className="rounded-full bg-[#e2f7ec] px-2 py-1 font-semibold text-[#1f7a4d]">
                                Best: {summary.bestSubmitted.totalEarnedMarks ?? 0}/
                                {summary.bestSubmitted.totalMarks ?? 0}
                              </span>
                            ) : null}
                            {summary.latestSubmitted?.submittedAt ? (
                              <span className="rounded-full bg-white px-2 py-1">
                                Last attempt: {formatSubmittedAt(summary.latestSubmitted.submittedAt)}
                              </span>
                            ) : null}
                            {summary.latestSubmitted ? (
                              <Link
                                href={`/mock-tests/attempt/${encodeURIComponent(
                                  summary.latestSubmitted.id
                                )}/result`}
                                className="rounded-full border border-[#d8e2f5] bg-white px-2 py-1 font-semibold text-[#1f2d57] hover:bg-[#eef2fd]"
                              >
                                View Last Result →
                              </Link>
                            ) : null}
                          </div>
                        ) : null}
                      </div>

                      <div className="flex flex-col items-stretch gap-2">
                        {!studentLoggedIn ? (
                          <Link
                            href={`/student/login?next=${encodeURIComponent(`/mock-tests/${test.id}`)}`}
                            className="inline-flex items-center justify-center rounded-full border border-[#15203f] bg-[#1f2d57] px-4 py-2 text-sm font-bold !text-white shadow-sm hover:bg-[#192549]"
                          >
                            Login to Start
                          </Link>
                        ) : showInProgress ? (
                          <Link
                            href={`/mock-tests/${encodeURIComponent(test.id)}`}
                            className="inline-flex items-center justify-center rounded-full bg-[#b46500] px-4 py-2 text-sm font-bold !text-white shadow-sm hover:bg-[#915100]"
                          >
                            ▶ Resume Attempt
                          </Link>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleStartOrRetake(test.id, hasSubmitted)}
                            className={`inline-flex items-center justify-center rounded-full px-4 py-2 text-sm font-bold !text-white shadow-sm ${
                              hasSubmitted
                                ? "bg-[#1f7a4d] hover:bg-[#176039]"
                                : "border border-[#15203f] bg-[#1f2d57] hover:bg-[#192549]"
                            }`}
                          >
                            {hasSubmitted ? "↻ Retake Test" : "Start Test"}
                          </button>
                        )}
                        <Link
                          href={`/mock-tests/${encodeURIComponent(test.id)}`}
                          className="inline-flex items-center justify-center rounded-full border border-[#d8e2f5] bg-white px-4 py-2 text-xs text-[#334164]"
                        >
                          Preview
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
      <SiteFooter
        footer={content.footer}
        whatsappNumber={content.branding.whatsappNumber}
        mapQuickLinkHref={mapQuickLinkHref}
      />
    </>
  );
}
