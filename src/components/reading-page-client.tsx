"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const ReadingAdPopup = dynamic(
  () => import("@/components/reading-ad-popup").then((m) => m.ReadingAdPopup),
  { ssr: false }
);
import SiteFooter from "@/components/site-footer";
import SiteHeader from "@/components/site-header";
import { clearStudentSessionCache, useStudentLoggedIn } from "@/hooks/use-student-session";
import { getHeaderLinks } from "@/lib/site-navigation";
import type { SiteContent } from "@/lib/types";

type Props = {
  content: SiteContent;
};

export default function ReadingPageClient({ content }: Props) {
  const studentLoggedIn = useStudentLoggedIn();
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

  const handleSearch = (query: string) => {
    const cleanQuery = query.trim().toLowerCase();
    if (!cleanQuery) return;
    const cards = Array.from(document.querySelectorAll<HTMLElement>(".reading-test-card"));
    const found = cards.find((card) => card.textContent?.toLowerCase().includes(cleanQuery));
    if (!found) return alert("No matching reading test found. Try another keyword.");
    found.scrollIntoView({ behavior: "smooth", block: "center" });
    found.style.outline = "2px solid var(--primary)";
    window.setTimeout(() => {
      found.style.outline = "";
    }, 1200);
  };

  const mapQuickLinkHref = (href: string) => {
    if (!href.startsWith("#")) return href;
    return `/${href}`;
  };

  const onStudentLogout = async () => {
    clearStudentSessionCache();
    await fetch("/api/student/logout", { method: "POST" });
    window.location.href = "/";
  };

  const activeReadingTitle =
    content.reading?.tests?.find((item) => item.id === content.reading?.activeTestId)?.title ||
    content.reading?.tests?.[0]?.title ||
    "Full Reading Passage";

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

      <main className="reading-catalog-page">
        <section className="section" id="reading-overview">
          <div className="container">
            <div className="section-head reveal in-view reading-catalog-head">
              <p className="eyebrow">IELTS Reading</p>
              <h2>Start Full Reading</h2>
              <p className="subtitle">
                Open the full reading passage and practice reading without quiz/test mode.
              </p>
            </div>
            <div className="reading-test-catalog">
              <article className="reading-test-card reveal in-view">
                <span className="reading-test-badge">Reading</span>
                <h3>{activeReadingTitle}</h3>
                <Link href="/reading/test" className="reading-test-cta">
                  Start Reading
                </Link>
              </article>
              <article className="reading-test-card reveal in-view">
                <span className="reading-test-badge">Mock Test</span>
                <h3>Reading mock tests (passage + questions)</h3>
                <Link href="/mock-tests" className="reading-test-cta">
                  Open mock tests
                </Link>
              </article>
            </div>
          </div>
        </section>
      </main>

      <ReadingAdPopup />

      <SiteFooter
        footer={content.footer}
        whatsappNumber={content.branding.whatsappNumber}
        mapQuickLinkHref={mapQuickLinkHref}
      />
    </>
  );
}
