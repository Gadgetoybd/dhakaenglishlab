"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import SiteFooter from "@/components/site-footer";
import SiteHeader from "@/components/site-header";
import { getHeaderLinks } from "@/lib/site-navigation";
import { getSectionQuestions } from "@/lib/mock-test-scoring";
import type { MockTestDefinition, SiteContent } from "@/lib/types";

type Props = {
  test: MockTestDefinition;
  content: SiteContent;
};

export default function MockTestPreviewClient({ test, content }: Props) {
  const isReadingOnlyTest = test.sections.every((section) => section.type === "reading");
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

  return (
    <>
      <SiteHeader logoHref="/" links={getHeaderLinks({ includeReading: true })} isDark={isDark} onToggleTheme={toggleTheme} />
      <div className="min-h-screen bg-[#eef2f9] p-4 md:p-6">
        <div className="mx-auto max-w-4xl space-y-4">
          <section className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
            <p className="text-xs uppercase tracking-[0.12em] text-[#6e7b9a]">
              {isReadingOnlyTest ? "Reading Test Preview" : "Mock Test Preview"}
            </p>
            <h1 className="text-2xl font-bold text-[#1f2d57]">{test.title}</h1>
            <p className="mt-2 text-sm text-[#5f739b]">{test.description || "No description provided."}</p>
            <p className="mt-2 text-sm text-[#34496f]">
              Duration: {test.totalDurationMinutes} min · Sections: {test.sections.length}
            </p>
          </section>

          <section className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold text-[#1f2d57]">Sections</h2>
            <div className="mt-3 space-y-2">
              {test.sections.map((section) => (
                <article key={section.id} className="rounded-xl border border-[#e2eaf8] p-3">
                  <p className="font-medium capitalize text-[#1f2d57]">
                    {section.title} ({section.type})
                  </p>
                  <p className="text-sm text-[#5f739b]">
                    Duration: {section.durationMinutes} min · Questions: {getSectionQuestions(section).length}
                  </p>
                  {section.instructions ? <p className="mt-1 text-sm text-[#5f739b]">{section.instructions}</p> : null}
                </article>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-[#dce5f5] bg-white p-5 text-center shadow-sm">
            <p className="text-sm text-[#5f739b]">
              {isReadingOnlyTest ? "Reading test attempt শুরু করতে student login required." : "Attempt শুরু করতে student login required."}
            </p>
            <div className="mt-3 flex justify-center gap-2">
              <Link
                href={`/student/login?next=${encodeURIComponent(`/mock-tests/${test.id}`)}`}
                className="inline-flex items-center rounded-full border border-[#15203f] bg-[#1f2d57] px-4 py-2 text-sm font-bold !text-white shadow-sm hover:bg-[#192549]"
              >
                {isReadingOnlyTest ? "Login to Start Reading Test" : "Login to Start Mock Test"}
              </Link>
              <Link href="/mock-tests" className="rounded-full border border-[#d8e2f5] bg-white px-4 py-2 text-sm">
                Back to Mock Tests
              </Link>
            </div>
          </section>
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
