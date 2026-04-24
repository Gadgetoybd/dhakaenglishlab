"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import SiteFooter from "@/components/site-footer";
import SiteHeader from "@/components/site-header";
import { getHeaderLinks } from "@/lib/site-navigation";
import type { SiteContent } from "@/lib/types";

type Props = {
  content: SiteContent;
  studentLoggedIn?: boolean;
};

export default function ReadingPageClient({ content, studentLoggedIn = false }: Props) {
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("del-theme") === "dark";
  });
  const [showReadingAdPopup, setShowReadingAdPopup] = useState(false);

  useEffect(() => {
    document.body.classList.toggle("dark", isDark);
  }, [isDark]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowReadingAdPopup(true);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, []);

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
    await fetch("/api/student/logout", { method: "POST" });
    window.location.href = "/";
  };

  const readingTests =
    content.reading?.tests && content.reading.tests.length
      ? content.reading.tests
      : [
          {
            id: "test-1",
            title: "Cambridge IELTS 18 Academic Reading Test 1",
            pdfUrl:
              content.reading?.pdfUrl || "/reading-tests/cambridge-ielts-18-academic-reading-test-1.pdf",
          },
        ];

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
              <h2>Choose Your Reading Test</h2>
              <p className="subtitle">
                Click on any test card to start. The test page opens with full-screen PDF reading and
                question panel together.
              </p>
            </div>
            <div className="reading-test-catalog">
              {readingTests.map((test) => (
                <article className="reading-test-card reveal in-view" key={test.id}>
                  <span className="reading-test-badge">Full Test</span>
                  <h3>{test.title}</h3>
                  <Link
                    href={{ pathname: "/reading/test", query: { testId: test.id } }}
                    className="reading-test-cta"
                  >
                    Take Test
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      {showReadingAdPopup ? (
        <div className="reading-ad-popup-overlay" role="dialog" aria-modal="true" aria-label="Reading class ad">
          <div className="reading-ad-popup-card">
            <button
              type="button"
              className="reading-ad-popup-close"
              aria-label="Close ad popup"
              onClick={() => setShowReadingAdPopup(false)}
            >
              ×
            </button>
            <a
              href="https://chat.whatsapp.com/JmVEzb8ygkF0ZYUit3tWUS?mode=gi_t"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Image
                src="/ads/reading-free-class-ad.png"
                alt="Free reading class advertisement"
                width={736}
                height={996}
                className="reading-ad-popup-image"
              />
            </a>
          </div>
        </div>
      ) : null}

      <SiteFooter
        footer={content.footer}
        whatsappNumber={content.branding.whatsappNumber}
        mapQuickLinkHref={mapQuickLinkHref}
      />
    </>
  );
}
