"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import SiteFooter from "@/components/site-footer";
import SiteHeader from "@/components/site-header";
import { getHeaderLinks } from "@/lib/site-navigation";
import { skillTracksForDisplay } from "@/lib/skill-tracks";
import type {
  AdmissionApplication,
  AdmissionStatus,
  MockTestAttempt,
  SiteContent,
  StudentPublicProfile,
} from "@/lib/types";

type Props = {
  content: SiteContent;
  student: StudentPublicProfile;
  admissions: AdmissionApplication[];
  attempts: MockTestAttempt[];
};

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(value);
}

function admissionStatusLabel(status: AdmissionStatus) {
  if (status === "payment_submitted") return "Payment submitted";
  if (status === "payment_verified") return "Payment verified";
  if (status === "admission_confirmed") return "Admission confirmed";
  return "Rejected";
}

function statusChipClass(status: AdmissionStatus) {
  if (status === "payment_submitted") return "is-pending";
  if (status === "payment_verified") return "is-submitted";
  if (status === "admission_confirmed") return "is-reviewed";
  return "is-rejected";
}

export default function StudentDashboardClient({ content, student, admissions, attempts }: Props) {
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

  const links = getHeaderLinks({ includeReading: true, studentLoggedIn: true });

  const mapQuickLinkHref = (href: string) => {
    if (!href.startsWith("#")) return href;
    return `/${href}`;
  };

  const logout = async () => {
    await fetch("/api/student/logout", { method: "POST" });
    window.location.href = "/student/login";
  };

  const ATTEMPTS_PER_PAGE = 10;
  const [attemptsPage, setAttemptsPage] = useState(1);
  const sortedAttempts = useMemo(
    () =>
      [...attempts].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      ),
    [attempts]
  );
  const totalAttemptPages = Math.max(1, Math.ceil(sortedAttempts.length / ATTEMPTS_PER_PAGE));
  const safeAttemptsPage = Math.min(attemptsPage, totalAttemptPages);
  const visibleAttempts = sortedAttempts.slice(
    (safeAttemptsPage - 1) * ATTEMPTS_PER_PAGE,
    safeAttemptsPage * ATTEMPTS_PER_PAGE
  );

  const readingTests = useMemo(() => {
    if (content.reading?.tests && content.reading.tests.length > 0) {
      return content.reading.tests;
    }
    if (content.reading?.pdfUrl) {
      return [
        {
          id: content.reading.activeTestId || "test-1",
          title: "Reading test",
          pdfUrl: content.reading.pdfUrl,
        },
      ];
    }
    return [];
  }, [content.reading]);

  const skillTracks = useMemo(
    () => skillTracksForDisplay(content.skillTracks || []).filter((t) => t.trim()),
    [content.skillTracks]
  );

  const quickStats = useMemo(() => {
    const pending = admissions.filter((a) => a.status === "payment_submitted").length;
    const confirmed = admissions.filter((a) => a.status === "admission_confirmed").length;
    const memberDate = new Date(student.created_at).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });

    return [
      { label: "Member since", value: memberDate, note: "Your account on Dhaka English Lab" },
      { label: "Admission requests", value: String(admissions.length), note: "Linked to your email" },
      { label: "Awaiting review", value: String(pending), note: "Payment submitted, pending admin" },
      { label: "Confirmed", value: String(confirmed), note: "Confirmed admissions" },
    ];
  }, [admissions, student.created_at]);

  const paymentSummary = useMemo(() => {
    if (admissions.length === 0) return null;
    const latest = admissions[0];
    const totalPaid = admissions.reduce((sum, a) => sum + Number(a.paid_amount || 0), 0);
    return { latest, totalPaid };
  }, [admissions]);

  return (
    <>
      <SiteHeader
        logoHref="/"
        links={links}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onStudentLogout={logout}
      />

      <main className="student-panel-page">
        <section className="section" id="student-overview">
          <div className="container">
            <div className="section-head student-panel-head reveal in-view">
              <p className="eyebrow">Student Panel</p>
              <h2>Welcome back, {student.full_name}</h2>
              <p className="subtitle">
                Your admissions, reading tests, and course list update from live site data.
              </p>
              <p className="student-head-meta">
                Signed in as {student.email}
                {student.last_login_at ? (
                  <>
                    {" "}
                    · Last session{" "}
                    {new Date(student.last_login_at).toLocaleString("en-US", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </>
                ) : null}
              </p>
            </div>

            <div className="student-quick-stats">
              {quickStats.map((item) => (
                <article className="student-stat-card reveal in-view" key={item.label}>
                  <p className="student-stat-label">{item.label}</p>
                  <p className="student-stat-value">{item.value}</p>
                  <p className="student-stat-note">{item.note}</p>
                </article>
              ))}
            </div>

            <div className="student-panel-grid">
              <section className="student-panel-card reveal in-view student-panel-card-wide">
                <div className="student-card-head">
                  <h3>My admissions</h3>
                  <span className="student-card-badge">{admissions.length} total</span>
                </div>
                {admissions.length === 0 ? (
                  <p className="student-empty-hint">
                    You have not submitted an admission request with this email yet.{" "}
                    <a href="/admission">Open admission form</a>
                  </p>
                ) : (
                  <ul className="student-timeline">
                    {admissions.map((item) => (
                      <li key={item.id}>
                        <span className="student-timeline-time">
                          {new Date(item.created_at).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                        <div>
                          <p className="student-timeline-title">
                            {item.course_name}
                            {item.live_course_id ? (
                              <span className="student-live-course-tag"> · Live course</span>
                            ) : null}
                          </p>
                          <p className="student-timeline-note">
                            {formatMoney(Number(item.paid_amount))} · {item.payment_method}
                          </p>
                          <span className={`student-status-chip ${statusChipClass(item.status)}`}>
                            {admissionStatusLabel(item.status)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="student-panel-card reveal in-view">
                <div className="student-card-head">
                  <h3>Reading tests</h3>
                  <Link href="/reading" className="text-link">
                    All tests
                  </Link>
                </div>
                {readingTests.length === 0 ? (
                  <p className="student-empty-hint">No reading tests are published yet. Check back soon.</p>
                ) : (
                  <ul className="student-task-list">
                    {readingTests.map((test) => (
                      <li key={test.id}>
                        <div>
                          <p className="student-task-title">{test.title || "Reading test"}</p>
                          <p className="student-task-due">
                            {test.pdfUrl ? "PDF ready" : "PDF not linked"}
                          </p>
                        </div>
                        {test.pdfUrl ? (
                          <Link
                            href={`/reading/test?testId=${encodeURIComponent(test.id)}`}
                            className="student-status-chip is-submitted"
                            style={{ textDecoration: "none" }}
                          >
                            Open
                          </Link>
                        ) : (
                          <span className="student-status-chip is-pending">Soon</span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="student-panel-card reveal in-view">
                <div className="student-card-head">
                  <h3>Courses on offer</h3>
                  <a href="/#lessons" className="text-link">
                    View on home
                  </a>
                </div>
                {skillTracks.length === 0 ? (
                  <p className="student-empty-hint">Course list is being updated by the institute.</p>
                ) : (
                  <ul className="student-task-list">
                    {skillTracks.map((title) => (
                      <li key={title}>
                        <div>
                          <p className="student-task-title">{title}</p>
                          <p className="student-task-due">Shown on the main website</p>
                        </div>
                        <span className="student-status-chip is-reviewed">Live</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="student-panel-card reveal in-view">
                <div className="student-card-head">
                  <h3>Mock test history</h3>
                  <Link href="/mock-tests" className="text-link">
                    Start new
                  </Link>
                </div>
                {sortedAttempts.length === 0 ? (
                  <p className="student-empty-hint">No mock test attempts yet. Start one from the mock tests page.</p>
                ) : (
                  <>
                    <ul className="student-task-list">
                      {visibleAttempts.map((attempt) => (
                        <li key={attempt.id}>
                          <div>
                            <p className="student-task-title">{attempt.testId}</p>
                            <p className="student-task-due">
                              {attempt.status.replace("_", " ")} ·{" "}
                              {new Date(attempt.updatedAt).toLocaleDateString("en-US", {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              })}
                            </p>
                          </div>
                          {attempt.status === "in_progress" ? (
                            <span className="student-status-chip is-pending">In Progress</span>
                          ) : (
                            <Link
                              href={`/mock-tests/attempt/${encodeURIComponent(attempt.id)}/result`}
                              className="student-status-chip is-reviewed"
                              style={{ textDecoration: "none" }}
                            >
                              View Result
                            </Link>
                          )}
                        </li>
                      ))}
                    </ul>
                    {totalAttemptPages > 1 ? (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "0.5rem",
                          marginTop: "0.85rem",
                          paddingTop: "0.75rem",
                          borderTop: "1px solid color-mix(in oklab, var(--border) 70%, transparent)",
                          fontSize: "0.78rem",
                        }}
                      >
                        <span style={{ color: "var(--muted)" }}>
                          Showing {(safeAttemptsPage - 1) * ATTEMPTS_PER_PAGE + 1}–
                          {Math.min(safeAttemptsPage * ATTEMPTS_PER_PAGE, sortedAttempts.length)} of{" "}
                          {sortedAttempts.length}
                        </span>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                          <button
                            type="button"
                            onClick={() => setAttemptsPage((p) => Math.max(1, p - 1))}
                            disabled={safeAttemptsPage <= 1}
                            className="student-pager-btn"
                            style={{
                              padding: "0.3rem 0.7rem",
                              borderRadius: "999px",
                              border: "1px solid color-mix(in oklab, var(--border) 80%, transparent)",
                              background: "var(--surface)",
                              color: "var(--text)",
                              cursor: safeAttemptsPage <= 1 ? "not-allowed" : "pointer",
                              opacity: safeAttemptsPage <= 1 ? 0.5 : 1,
                              fontWeight: 600,
                            }}
                          >
                            ← Prev
                          </button>
                          <span style={{ fontWeight: 600, color: "var(--text)" }}>
                            Page {safeAttemptsPage} / {totalAttemptPages}
                          </span>
                          <button
                            type="button"
                            onClick={() => setAttemptsPage((p) => Math.min(totalAttemptPages, p + 1))}
                            disabled={safeAttemptsPage >= totalAttemptPages}
                            className="student-pager-btn"
                            style={{
                              padding: "0.3rem 0.7rem",
                              borderRadius: "999px",
                              border: "1px solid color-mix(in oklab, var(--border) 80%, transparent)",
                              background: "var(--surface)",
                              color: "var(--text)",
                              cursor: safeAttemptsPage >= totalAttemptPages ? "not-allowed" : "pointer",
                              opacity: safeAttemptsPage >= totalAttemptPages ? 0.5 : 1,
                              fontWeight: 600,
                            }}
                          >
                            Next →
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </>
                )}
              </section>

              <section className="student-panel-card reveal in-view">
                <div className="student-card-head">
                  <h3>Payments</h3>
                  <span className="student-card-badge">From your requests</span>
                </div>
                {!paymentSummary ? (
                  <p className="student-empty-hint">
                    No payment records yet. Submit fees through the{" "}
                    <a href="/admission">admission page</a>.
                  </p>
                ) : (
                  <>
                    <div className="student-payment-summary">
                      <div>
                        <p>Latest request</p>
                        <h4>{formatMoney(Number(paymentSummary.latest.paid_amount))}</h4>
                        <span>
                          {new Date(paymentSummary.latest.created_at).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}{" "}
                          · {admissionStatusLabel(paymentSummary.latest.status)}
                        </span>
                      </div>
                      <div>
                        <p>Total (all requests)</p>
                        <h4>{formatMoney(paymentSummary.totalPaid)}</h4>
                        <span>Sum of amounts you submitted</span>
                      </div>
                    </div>
                    <a href="/admission" className="btn btn-primary student-payment-btn">
                      New admission / payment
                    </a>
                  </>
                )}
              </section>
            </div>

            <div className="student-panel-logout-wrap">
              <button type="button" className="btn btn-secondary" onClick={logout}>
                Logout
              </button>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter
        footer={content.footer}
        whatsappNumber={content.branding.whatsappNumber}
        mapQuickLinkHref={mapQuickLinkHref}
      />
    </>
  );
}
