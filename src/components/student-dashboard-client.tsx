"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ReadingResultsModal } from "@/components/reading-results-modal";
import SiteFooter from "@/components/site-footer";
import SiteHeader from "@/components/site-header";
import { formatTimeTaken } from "@/lib/mock-test-timer";
import { getHeaderLinks } from "@/lib/site-navigation";
import { skillTracksForDisplay } from "@/lib/skill-tracks";
import type {
  ReadingQuestionPublic,
  ReadingReviewItem,
  ReadingStudentMockInProgress,
  ReadingStudentMockSubmission,
} from "@/lib/reading-db-types";
import type { AdmissionApplication, AdmissionStatus, SiteContent, StudentPublicProfile } from "@/lib/types";

type Props = {
  content: SiteContent;
  student: StudentPublicProfile;
  admissions: AdmissionApplication[];
  mockSubmissions: ReadingStudentMockSubmission[];
  mockInProgress: ReadingStudentMockInProgress[];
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

export default function StudentDashboardClient({
  content,
  student,
  admissions,
  mockSubmissions,
  mockInProgress,
}: Props) {
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("del-theme") === "dark";
  });

  const [dashMockResult, setDashMockResult] = useState<{
    testId: string;
    testTitle: string;
    questions: ReadingQuestionPublic[];
    reviewItems: ReadingReviewItem[];
    correctCount: number;
    total: number;
  } | null>(null);
  const [dashMockResultOpen, setDashMockResultOpen] = useState(false);
  const [dashMockResultLoadingId, setDashMockResultLoadingId] = useState<string | null>(null);
  const [dashMockRetaking, setDashMockRetaking] = useState(false);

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

  const openMockResultOnDashboard = async (testId: string, testTitle: string) => {
    setDashMockResultLoadingId(testId);
    try {
      const sessRes = await fetch(`/api/reading/tests/${encodeURIComponent(testId)}/session`);
      const sess = (await sessRes.json()) as {
        ok?: boolean;
        test?: { title: string };
        questions?: ReadingQuestionPublic[];
        savedAnswers?: Record<string, string>;
        error?: string;
      };
      if (!sessRes.ok || !sess.ok || !sess.questions?.length) {
        alert(sess.error || "Could not load this mock test.");
        return;
      }
      const answers = sess.savedAnswers && typeof sess.savedAnswers === "object" ? sess.savedAnswers : {};
      const revRes = await fetch(`/api/reading/tests/${encodeURIComponent(testId)}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const rev = (await revRes.json()) as {
        ok?: boolean;
        review?: ReadingReviewItem[];
        correctCount?: number;
        total?: number;
        error?: string;
      };
      if (!revRes.ok || !rev.ok || !rev.review) {
        alert(rev.error || "Could not load your results.");
        return;
      }
      const total = typeof rev.total === "number" ? rev.total : rev.review.length;
      const correct =
        typeof rev.correctCount === "number" ? rev.correctCount : rev.review.filter((r) => r.is_correct).length;
      setDashMockResult({
        testId,
        testTitle: sess.test?.title?.trim() || testTitle,
        questions: sess.questions,
        reviewItems: rev.review,
        correctCount: correct,
        total,
      });
      setDashMockResultOpen(true);
    } catch {
      alert("Could not load your results.");
    } finally {
      setDashMockResultLoadingId(null);
    }
  };

  const closeDashMockResult = () => {
    setDashMockResultOpen(false);
    setDashMockResult(null);
  };

  const retakeMockFromDashboard = async () => {
    if (!dashMockResult) return;
    if (!window.confirm("Clear all your answers for this test and start again?")) return;
    setDashMockRetaking(true);
    try {
      const res = await fetch(`/api/reading/tests/${encodeURIComponent(dashMockResult.testId)}/reset`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        alert(data.error || "Could not reset the test.");
        return;
      }
      window.location.href = `/mock-tests/${encodeURIComponent(dashMockResult.testId)}`;
    } catch {
      alert("Could not reset the test.");
    } finally {
      setDashMockRetaking(false);
    }
  };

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
                  <Link href="/#lessons" className="text-link">
                    View on home
                  </Link>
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
                  <h3>Mock tests</h3>
                  <Link href="/mock-tests" className="text-link">
                    Open list
                  </Link>
                </div>
                <p className="student-empty-hint" style={{ marginBottom: "0.75rem" }}>
                  Reading mocks: passage on the left, questions on the right. Answers save automatically when you are
                  signed in. Each time you <strong className="font-medium text-[#334164]">Submit</strong> a mock, your
                  score is saved below.
                </p>
                <Link
                  href="/mock-tests"
                  className="student-status-chip is-reviewed"
                  style={{ textDecoration: "none", display: "inline-block", marginBottom: "1rem" }}
                >
                  Go to mock tests
                </Link>
                <div style={{ marginBottom: "1.25rem" }}>
                  <p className="student-card-badge" style={{ marginBottom: "0.5rem" }}>
                    Continue (incomplete)
                  </p>
                  {mockInProgress.length === 0 ? (
                    <p className="student-empty-hint">No tests in progress. Start a mock from the list above.</p>
                  ) : (
                    <ul className="student-task-list">
                      {mockInProgress.map((row) => (
                        <li key={row.test_id}>
                          <div>
                            <p className="student-task-title">{row.test_title}</p>
                            <p className="student-task-due">
                              {row.answered_count}/{row.total_questions} questions with answers
                              {row.answered_count >= row.total_questions ? " · ready to submit" : ""}
                            </p>
                          </div>
                          <Link
                            href={`/mock-tests/${row.test_id}`}
                            className="student-status-chip is-submitted"
                            style={{ textDecoration: "none" }}
                          >
                            Open
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div>
                  <p className="student-card-badge" style={{ marginBottom: "0.5rem" }}>
                    Your results (submit history)
                  </p>
                  {mockSubmissions.length === 0 ? (
                    <p className="student-empty-hint">
                      No submitted mocks yet. Open a test, answer the questions, then press <strong>Submit</strong> to
                      see your score here.
                    </p>
                  ) : (
                    <ul className="student-task-list">
                      {mockSubmissions.map((row) => {
                        const pct = row.total > 0 ? Math.round((row.correct_count / row.total) * 100) : 0;
                        const when = new Date(row.created_at).toLocaleString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        });
                        return (
                          <li key={row.id}>
                            <div>
                              <p className="student-task-title">{row.test_title}</p>
                              <p className="student-task-due">
                                {when} · {row.correct_count}/{row.total} correct ({pct}%)
                                {row.time_taken_seconds != null
                                  ? ` · ${formatTimeTaken(row.time_taken_seconds)}`
                                  : ""}
                              </p>
                            </div>
                            <button
                              type="button"
                              className="student-status-chip is-reviewed"
                              style={{
                                border: "none",
                                cursor: dashMockResultLoadingId === row.test_id ? "wait" : "pointer",
                              }}
                              disabled={dashMockResultLoadingId === row.test_id}
                              onClick={() => void openMockResultOnDashboard(row.test_id, row.test_title)}
                            >
                              {dashMockResultLoadingId === row.test_id ? "Loading…" : "View result"}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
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

      {dashMockResult ? (
        <ReadingResultsModal
          open={dashMockResultOpen}
          onClose={closeDashMockResult}
          onRetake={() => void retakeMockFromDashboard()}
          testTitle={dashMockResult.testTitle}
          reviewItems={dashMockResult.reviewItems}
          questions={dashMockResult.questions}
          correctCount={dashMockResult.correctCount}
          total={dashMockResult.total}
          retaking={dashMockRetaking}
          opaqueBackdrop
        />
      ) : null}
    </>
  );
}
