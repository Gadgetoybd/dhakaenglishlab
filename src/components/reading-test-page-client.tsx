"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import SiteHeader from "@/components/site-header";
import { clearStudentSessionCache, useStudentLoggedIn } from "@/hooks/use-student-session";
import { getHeaderLinks } from "@/lib/site-navigation";
import type { SiteContent } from "@/lib/types";

type Props = {
  content: SiteContent;
};
export default function ReadingTestPageClient({ content }: Props) {
  const studentLoggedIn = useStudentLoggedIn();
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("del-theme") === "dark";
  });
  const [isPdfFocusMode, setIsPdfFocusMode] = useState(true);
  const readingTests =
    content.reading?.tests && content.reading.tests.length
      ? content.reading.tests
      : [
          {
            id: "test-1",
            title: "Test 1",
            pdfUrl:
              content.reading?.pdfUrl || "/reading-tests/cambridge-ielts-18-academic-reading-test-1.pdf",
          },
        ];

  const selectedTest =
    readingTests.find((item) => item.id === content.reading?.activeTestId) || readingTests[0];
  const readingPdfUrl =
    selectedTest?.pdfUrl || "/reading-tests/cambridge-ielts-18-academic-reading-test-1.pdf";

  useEffect(() => {
    document.body.classList.toggle("dark", isDark);
  }, [isDark]);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    document.body.classList.toggle("dark", nextDark);
    localStorage.setItem("del-theme", nextDark ? "dark" : "light");
  };

  const handleSearch = () => {
    window.location.href = "/reading";
  };

  const onStudentLogout = async () => {
    clearStudentSessionCache();
    await fetch("/api/student/logout", { method: "POST" });
    window.location.href = "/";
  };

  const viewerPdfUrl = `${readingPdfUrl}#toolbar=1&navpanes=1&scrollbar=1&page=1&view=FitH`;

  return (
    <>
      <SiteHeader
        logoHref="/"
        links={getHeaderLinks({ includeReading: true, studentLoggedIn })}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onSearch={handleSearch}
        onStudentLogout={studentLoggedIn ? onStudentLogout : undefined}
      />

      <main
        className={`reading-fullpage-main reading-test-page ${
          isPdfFocusMode ? "reading-test-focus-mode" : ""
        }`}
      >
        <section className="reading-fullpage-section">
          <div className="container">
            <div className="reading-fullpage-toolbar">
              <div className="reading-fullpage-title">
                <p className="eyebrow">Reading</p>
                <h1>{selectedTest?.title || "Full Reading Passage"}</h1>
              </div>

              <div className="reading-fullpage-actions">
                <a href={readingPdfUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
                  New Tab
                </a>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setIsPdfFocusMode((prev) => !prev)}
                >
                  {isPdfFocusMode ? "Standard View" : "PDF Focus Mode"}
                </button>
                <Link href="/reading" className="btn btn-primary">
                  Back to Reading
                </Link>
              </div>
            </div>

            <div className={`reading-exam-grid ${isPdfFocusMode ? "pdf-focus" : ""}`}>
              <article className="reading-passage-panel">
                <div className="reading-panel-head">
                  <h3>Reading Passage</h3>
                  <p>Read the full passage from start to finish.</p>
                </div>
                <div className="reading-pdf-frame">
                  <iframe src={viewerPdfUrl} title="Full page IELTS Reading PDF" className="reading-pdf-iframe" />
                </div>
              </article>
            </div>
          </div>
        </section>
      </main>

    </>
  );
}
