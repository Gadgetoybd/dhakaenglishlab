"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import SiteHeader from "@/components/site-header";
import { clearStudentSessionCache, useStudentLoggedIn } from "@/hooks/use-student-session";
import {
  MOCK_TEST_CATEGORIES_LIVE,
  MOCK_TEST_CATEGORY_LABELS,
  isMockTestCategoryLive,
  parseMockTestCategory,
} from "@/lib/mock-test-categories";
import { getHeaderLinks } from "@/lib/site-navigation";
import type { ReadingTestSummary } from "@/lib/reading-db-types";

const DEFAULT_LIST_BASE = "/reading/practice";

const DEFAULT_HERO = {
  eyebrow: "Reading practice",
  title: "Interactive tests",
  subtitle: "Passage on the left, questions on the right — all content loads from our database.",
  cardBadge: "Practice",
};

const MOCK_HERO = {
  eyebrow: "Mock test",
  title: "Reading mock tests",
  subtitle:
    "Passage and questions from our database. Listening, Writing, and Speaking will be added here over time.",
  cardBadge: "Mock",
};

type Props = {
  /** List + attempt URLs base, e.g. `/mock-tests` or `/reading/practice`. */
  listBasePath?: string;
};

export default function ReadingPracticeCatalogClient({
  listBasePath = DEFAULT_LIST_BASE,
}: Props) {
  const studentLoggedIn = useStudentLoggedIn();
  const [isDark, setIsDark] = useState(false);
  const [tests, setTests] = useState<ReadingTestSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [setupHint, setSetupHint] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const dark = localStorage.getItem("del-theme") === "dark";
    const timer = window.setTimeout(() => {
      setIsDark(dark);
      document.body.classList.toggle("dark", dark);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("dark", isDark);
  }, [isDark]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/reading/tests");
        const data = (await res.json()) as {
          ok?: boolean;
          tests?: ReadingTestSummary[];
          error?: string;
          notice?: string;
          setupHint?: string;
        };
        if (cancelled) return;
        if (!res.ok || !data.ok) {
          setError(data.error || "Could not load tests.");
          setNotice(null);
          setSetupHint(null);
          return;
        }
        setTests(data.tests ?? []);
        setNotice(data.notice?.trim() || null);
        setSetupHint(data.setupHint?.trim() || null);
        setError(null);
      } catch {
        if (!cancelled) setError("Could not load tests.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const testsNormalized = useMemo(
    () =>
      tests.map((t) => ({
        ...t,
        mock_category: parseMockTestCategory(t.mock_category),
      })),
    [tests]
  );

  const testsVisible = useMemo(
    () => testsNormalized.filter((t) => isMockTestCategoryLive(t.mock_category)),
    [testsNormalized]
  );

  const testsByCategory = useMemo(() => {
    const m = Object.fromEntries(MOCK_TEST_CATEGORIES_LIVE.map((k) => [k, [] as ReadingTestSummary[]])) as Record<
      (typeof MOCK_TEST_CATEGORIES_LIVE)[number],
      ReadingTestSummary[]
    >;
    for (const t of testsVisible) {
      m[t.mock_category].push(t);
    }
    return m;
  }, [testsVisible]);

  const useGroupedCatalog = MOCK_TEST_CATEGORIES_LIVE.length > 1;

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.body.classList.toggle("dark", next);
    localStorage.setItem("del-theme", next ? "dark" : "light");
  };

  const onStudentLogout = async () => {
    clearStudentSessionCache();
    await fetch("/api/student/logout", { method: "POST" });
    window.location.href = "/";
  };

  const hero = listBasePath === "/mock-tests" ? MOCK_HERO : DEFAULT_HERO;
  const isMockCatalog = listBasePath === "/mock-tests";
  const pageTitleClass = isMockCatalog ? "mock-test-page-title" : undefined;
  const cardTitleClass = isMockCatalog ? "mock-test-card-title" : undefined;

  return (
    <>
      <SiteHeader
        logoHref="/"
        links={getHeaderLinks({ includeReading: true, studentLoggedIn })}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onSearch={() => {
          window.location.href = "/reading";
        }}
        onStudentLogout={studentLoggedIn ? onStudentLogout : undefined}
      />

      <main className={isMockCatalog ? "reading-catalog-page mock-tests-catalog" : "reading-catalog-page"}>
        <section className="section">
          <div className="container">
            <div className="section-head reveal in-view reading-catalog-head">
              <p className="eyebrow">{hero.eyebrow}</p>
              <h2 className={pageTitleClass}>{hero.title}</h2>
              <p className="subtitle">{hero.subtitle}</p>
            </div>

            {error ? <p className="text-sm text-rose-700">{error}</p> : null}

            {notice && !error ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
                <p>{notice}</p>
                {process.env.NODE_ENV === "development" && setupHint ? (
                  <p className="mt-2 border-t border-amber-200/80 pt-2 font-mono text-xs text-amber-900/90">
                    {setupHint}
                  </p>
                ) : null}
              </div>
            ) : null}

            {!error && testsVisible.length === 0 && !notice ? (
              <p className="text-sm text-[#5b6877]">No published tests yet. Check back soon.</p>
            ) : null}

            {!error && testsVisible.length === 0 && notice ? (
              <p className="text-sm text-[#5b6877]">
                No tests to show yet. After the database is ready, publish at least one test in the admin.
              </p>
            ) : null}

            {useGroupedCatalog ? (
              <div className="space-y-10">
                {MOCK_TEST_CATEGORIES_LIVE.map((cat) => {
                  const list = testsByCategory[cat];
                  if (!list.length) return null;
                  return (
                    <div key={cat}>
                      <h3 className="mb-4 text-lg font-semibold text-[#1f2d57]">
                        {MOCK_TEST_CATEGORY_LABELS[cat]}
                      </h3>
                      <div className="reading-test-catalog">
                        {list.map((t) => (
                          <article key={t.id} className="reading-test-card reveal in-view">
                            <span className="reading-test-badge">{hero.cardBadge}</span>
                            <h3 className={cardTitleClass}>{t.title}</h3>
                            <Link href={`${listBasePath}/${t.id}`} className="reading-test-cta">
                              Start
                            </Link>
                          </article>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="reading-test-catalog">
                {testsVisible.map((t) => (
                  <article key={t.id} className="reading-test-card reveal in-view">
                    <span className="reading-test-badge">{hero.cardBadge}</span>
                    <h3 className={cardTitleClass}>{t.title}</h3>
                    <Link href={`${listBasePath}/${t.id}`} className="reading-test-cta">
                      Start
                    </Link>
                  </article>
                ))}
              </div>
            )}

            {listBasePath !== "/mock-tests" ? (
              <p className="mt-6 text-sm text-[#5b6877]">
                Prefer PDF-only mode?{" "}
                <Link href="/reading/test" className="font-medium text-[var(--primary)] underline">
                  Open full PDF reading
                </Link>
                .
              </p>
            ) : null}
          </div>
        </section>
      </main>
    </>
  );
}
