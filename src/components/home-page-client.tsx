"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";

const ReadingAdPopup = dynamic(
  () => import("@/components/reading-ad-popup").then((m) => m.ReadingAdPopup),
  { ssr: false }
);
import SiteFooter from "@/components/site-footer";
import SiteHeader from "@/components/site-header";
import { getHeaderLinks } from "@/lib/site-navigation";
import {
  buildHomeSearchIndex,
  searchHomeIndex,
  type HomeSearchResult,
} from "@/lib/home-search";
import {
  isMockTestCategoryLive,
  MOCK_TEST_CATEGORY_ADMIN_HINT,
  MOCK_TEST_CATEGORY_KEYS,
  MOCK_TEST_CATEGORY_LABELS,
  parseMockTestCategory,
} from "@/lib/mock-test-categories";
import { clearStudentSessionCache, useStudentLoggedIn } from "@/hooks/use-student-session";
import { skillTracksForDisplay } from "@/lib/skill-tracks";
import type { ReadingTestSummary } from "@/lib/reading-db-types";
import type { LiveCourse, SiteContent } from "@/lib/types";

type Props = {
  content: SiteContent;
  liveCourses: LiveCourse[];
  publishedTests?: ReadingTestSummary[];
};

function IconMail(props: { className?: string }) {
  return (
    <svg className={props.className} width={22} height={22} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 6.5h16a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 16V8A1.5 1.5 0 0 1 4 6.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path d="m3 7.5 8.2 6.1a1.5 1.5 0 0 0 1.8 0L21 7.5" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function IconPhone(props: { className?: string }) {
  return (
    <svg className={props.className} width={22} height={22} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M8.5 3.5h2.2c.5 0 .9.3 1 .8l.8 3.2c.1.4 0 .8-.3 1.1l-1.4 1.4a12 12 0 0 0 5.1 5.1l1.4-1.4c.3-.3.7-.4 1.1-.3l3.2.8c.5.1.8.5.8 1v2.2c0 .8-.6 1.5-1.4 1.6A17 17 0 0 1 3.9 5c.1-.8.8-1.4 1.6-1.4Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconMap(props: { className?: string }) {
  return (
    <svg className={props.className} width={22} height={22} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 21s7-4.35 7-10a7 7 0 1 0-14 0c0 5.65 7 10 7 10Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="11" r="2.2" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function IconFaqChevron(props: { className?: string }) {
  return (
    <svg
      className={props.className}
      width={20}
      height={20}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function HeroFocusItemLabel({ label }: { label: string }) {
  const marker = "Download";
  const idx = label.lastIndexOf(marker);
  if (idx === -1) return <span className="hero-card-list-label">{label}</span>;
  return (
    <>
      <span className="hero-card-list-label">{label.slice(0, idx).trimEnd()}</span>
      <span className="hero-focus-download">{marker}</span>
    </>
  );
}

function heroFocusItemHref(label: string): string | null {
  const map: Record<string, string> = {
    "Reading Free Materials Download": "/reading",
    "Writing Free Materials Download": "/reading",
    "Speaking Free Materials Download": "/reading",
    "Listening Free Materials Download": "/reading",
    "Listing Free Materials Download": "/reading",
  };
  return map[label] ?? null;
}

function formatLiveCoursePrice(bdt: number) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(bdt);
}

export default function HomePageClient({
  content,
  liveCourses,
  publishedTests = [],
}: Props) {
  const studentLoggedIn = useStudentLoggedIn();
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("del-theme") === "dark";
  });

  const tracks = useMemo(() => skillTracksForDisplay(content.skillTracks || []), [content.skillTracks]);

  const publishedTestsByCategory = useMemo(() => {
    const counts: Partial<Record<(typeof MOCK_TEST_CATEGORY_KEYS)[number], number>> = {};
    for (const test of publishedTests) {
      const cat = parseMockTestCategory(test.mock_category);
      counts[cat] = (counts[cat] ?? 0) + 1;
    }
    return counts;
  }, [publishedTests]);
  const headerLinks = useMemo(() => getHeaderLinks({ studentLoggedIn }), [studentLoggedIn]);
  const [newsletterStatus, setNewsletterStatus] = useState("");
  const [searchInput, setSearchInput] = useState("");
  /** Locked when user presses Search — stays visible when clicking elsewhere on the page. */
  const [submittedSearch, setSubmittedSearch] = useState("");

  const searchIndex = useMemo(
    () => buildHomeSearchIndex(content, liveCourses, tracks, headerLinks, publishedTests),
    [content, liveCourses, tracks, headerLinks, publishedTests]
  );

  const dropdownResults = useMemo(
    () => searchHomeIndex(searchIndex, searchInput),
    [searchIndex, searchInput]
  );

  const submittedResults = useMemo(
    () => searchHomeIndex(searchIndex, submittedSearch),
    [searchIndex, submittedSearch]
  );

  const showSearchResultsPanel = submittedSearch.trim().length > 0;

  useEffect(() => {
    document.body.classList.toggle("dark", isDark);

    const revealItems = document.querySelectorAll(".reveal");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in-view");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12 }
    );

    revealItems.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, [isDark]);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    document.body.classList.toggle("dark", nextDark);
    localStorage.setItem("del-theme", nextDark ? "dark" : "light");
  };

  const onStudentLogout = async () => {
    clearStudentSessionCache();
    await fetch("/api/student/logout", { method: "POST" });
    window.location.href = "/";
  };

  const goToSearchResult = (result: HomeSearchResult) => {
    if (result.href && result.href.startsWith("/")) {
      window.location.href = result.href;
      return;
    }
    const el = document.getElementById(result.targetId);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    el.classList.add("home-search-highlight");
    window.setTimeout(() => el.classList.remove("home-search-highlight"), 1600);
  };

  const handleSearch = (query: string) => {
    const trimmed = query.trim();
    setSearchInput(trimmed);
    setSubmittedSearch(trimmed);
    if (!trimmed) return;
    window.setTimeout(() => {
      document.getElementById("search-results")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  const clearSearch = () => {
    setSearchInput("");
    setSubmittedSearch("");
  };

  return (
    <>
      <SiteHeader
        logoHref="/"
        links={getHeaderLinks({ studentLoggedIn })}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onSearch={handleSearch}
        searchQuery={searchInput}
        onSearchQueryChange={(value) => {
          setSearchInput(value);
          if (!value.trim()) setSubmittedSearch("");
        }}
        searchResults={dropdownResults}
        searchResultsEmpty={searchInput.trim().length > 0 && dropdownResults.length === 0}
        onSelectSearchResult={(result) => {
          const q = searchInput.trim();
          if (q) setSubmittedSearch(q);
          goToSearchResult(result);
        }}
        onStudentLogout={studentLoggedIn ? onStudentLogout : undefined}
      />

      <main>
        <section className="hero section" id="home">
          <div className="container hero-grid">
            <div className="hero-content reveal">
              <p className="eyebrow">{content.hero.eyebrow}</p>
              <h1>{content.hero.title}</h1>
              <p className="subtitle">{content.hero.subtitle}</p>
              <div className="hero-cta">
                <a href={content.hero.ctaPrimary.href} className="btn btn-primary">
                  {content.hero.ctaPrimary.label}
                </a>
                <a
                  href="https://chat.whatsapp.com/JmVEzb8ygkF0ZYUit3tWUS?mode=gi_t"
                  className="btn btn-secondary btn-free-class"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Join Free Class on WhatsApp
                </a>
              </div>
              <ul className="hero-badges">
                {content.hero.badges.map((badge) => (
                  <li key={badge}>{badge}</li>
                ))}
              </ul>
            </div>

            <div className="hero-card reveal">
              <div className="hero-card-top">
                <h3>{content.hero.focusTitle}</h3>
                <span className="hero-card-meta">
                  {content.hero.focusItems.length} skill downloads
                </span>
              </div>
              <ul className="hero-card-list">
                {content.hero.focusItems.map((item) => {
                  const href = heroFocusItemHref(item);
                  return (
                    <li key={item}>
                      <span className="hero-card-check" aria-hidden />
                      {href ? (
                        <a href={href} className="hero-card-list-link">
                          <HeroFocusItemLabel label={item} />
                        </a>
                      ) : (
                        <span className="hero-card-list-body">
                          <HeroFocusItemLabel label={item} />
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
              <a
                href={content.hero.focusLink.href}
                className="hero-card-cta"
                {...(content.hero.focusLink.href.startsWith("http")
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
              >
                {content.hero.focusLink.label}
              </a>
            </div>
          </div>
        </section>

        {showSearchResultsPanel ? (
          <section className="section home-search-results-section" id="search-results" aria-live="polite">
            <div className="container">
              <div className="section-head reveal in-view home-search-results-head">
                <div>
                  <p className="eyebrow">Search</p>
                  <h2>
                    {submittedResults.length === 0
                      ? `No results for “${submittedSearch.trim()}”`
                      : `${submittedResults.length} result${submittedResults.length === 1 ? "" : "s"} for “${submittedSearch.trim()}”`}
                  </h2>
                </div>
                <button type="button" className="btn btn-secondary home-search-clear-btn" onClick={clearSearch}>
                  Clear search
                </button>
              </div>
              {submittedResults.length === 0 ? (
                <p className="home-search-results-hint">
                  Try <strong>reading</strong>, <strong>mock test</strong>, <strong>IELTS</strong>, speaking, or FAQ.
                </p>
              ) : (
                <ul className="home-search-results-list">
                  {submittedResults.map((result) => (
                    <li key={result.id}>
                      <button
                        type="button"
                        className="home-search-results-item"
                        onClick={() => goToSearchResult(result)}
                      >
                        <span className="home-search-results-cat">{result.category}</span>
                        <span className="home-search-results-title">{result.title}</span>
                        <p className="home-search-results-snippet">{result.snippet}</p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        ) : null}

        <section className="section mock-tests-focus-section" id="mock-tests">
          <div className="container">
            <div className="section-head reveal">
              <p className="eyebrow">Mock exams</p>
              <h2>Mock Test</h2>
              <p className="subtitle">
                Reading, Listening, Writing &amp; Speaking — timed IELTS-style practice by skill.
              </p>
            </div>
            <div className="skill-tracks-grid mock-tests-focus-grid">
              {MOCK_TEST_CATEGORY_KEYS.map((key) => {
                const live = isMockTestCategoryLive(key);
                const label = MOCK_TEST_CATEGORY_LABELS[key];
                const count = publishedTestsByCategory[key] ?? 0;
                return (
                  <article
                    className={`card reveal${live ? "" : " mock-tests-focus-card--soon"}`}
                    key={key}
                  >
                    <h3>{label}</h3>
                    {live ? (
                      <>
                        {count > 0 ? (
                          <p className="mock-tests-focus-meta">
                            {count} published test{count === 1 ? "" : "s"}
                          </p>
                        ) : (
                          <p className="mock-tests-focus-meta">Browse timed reading mocks</p>
                        )}
                        <a className="skill-track-link mock-tests-focus-link" href="/mock-tests">
                          Open {label} mocks
                        </a>
                      </>
                    ) : (
                      <p className="mock-tests-focus-hint">{MOCK_TEST_CATEGORY_ADMIN_HINT[key]}</p>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="section" id="categories">
          <div className="container">
            <div className="section-head reveal">
              <p className="eyebrow">Core Focus</p>
              <h2>Reading, Listening, Writing &amp; Speaking</h2>
            </div>
            <div className="skill-tracks-grid">
              {tracks.map((track) => (
                <article className="card reveal" key={track}>
                  <h3>{track}</h3>
                  {track.toLowerCase() === "reading" ? (
                    <a className="skill-track-link" href="/reading">
                      Open IELTS Reading
                    </a>
                  ) : null}
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="live-courses">
          <div className="container">
            <div className="section-head reveal">
              <p className="eyebrow">Live batches</p>
              <h2>Live Courses</h2>
              <p className="subtitle">
                Join an upcoming live class. Apply with payment from the admission page; our team verifies and
                confirms your seat.
              </p>
            </div>
            {liveCourses.length === 0 ? (
              <p className="live-courses-empty reveal">New live courses will appear here when announced.</p>
            ) : (
              <div className="live-courses-grid">
                {liveCourses.map((course) => (
                  <article className="live-course-card reveal" key={course.id}>
                    <div className="live-course-card-head">
                      <h3>{course.title}</h3>
                      <span className="live-course-price">{formatLiveCoursePrice(course.price_bdt)}</span>
                    </div>
                    {course.schedule_summary ? (
                      <p className="live-course-schedule">{course.schedule_summary}</p>
                    ) : null}
                    {course.description ? <p className="live-course-desc">{course.description}</p> : null}
                    {course.meeting_link ? (
                      <p className="live-course-meet">
                        <span className="live-course-meet-label">Class link</span>
                        <a href={course.meeting_link} target="_blank" rel="noopener noreferrer">
                          Open meeting link
                        </a>
                      </p>
                    ) : null}
                    <div className="live-course-actions">
                      {course.accepting_admissions ? (
                        <a className="btn btn-primary" href={`/admission?liveCourse=${course.id}`}>
                          Admission &amp; payment
                        </a>
                      ) : (
                        <span className="live-course-closed">Admission closed for this batch</span>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="section" id="lessons">
          <div className="container">
            <div className="section-head reveal">
              <p className="eyebrow">Featured Lessons</p>
              <h2>Popular Lessons This Week</h2>
            </div>
            <div className="lessons-grid">
              {content.featuredLessons.map((lesson) => (
                <article className="lesson-card reveal" key={lesson.title}>
                  <Image src={lesson.image} alt={lesson.title} width={800} height={500} />
                  <div className="lesson-content">
                    <h3>{lesson.title}</h3>
                    <p>{lesson.description}</p>
                    <a href={lesson.link} className="btn btn-ghost">
                      Read More
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="why-us">
          <div className="container">
            <div className="section-head reveal">
              <p className="eyebrow">Why Choose Us</p>
              <h2>Built for Real Learners</h2>
            </div>
            <div className="why-grid">
              {content.whyChoose.map((item) => (
                <article className="mini-card reveal" key={item.title}>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="testimonials">
          <div className="container">
            <div className="section-head reveal">
              <p className="eyebrow">Success Stories</p>
              <h2>What Learners Say</h2>
            </div>
            <div className="testimonials-grid">
              {content.testimonials.map((item) => (
                <blockquote className="testimonial-card reveal" key={item.name}>
                  <p className="testimonial-quote">&ldquo;{item.quote}&rdquo;</p>
                  <footer className="testimonial-author">{item.name}</footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="newsletter">
          <div className="container">
            <div className="newsletter-panel reveal">
              <div className="newsletter-copy">
                <p className="eyebrow">Newsletter</p>
                <h2>{content.newsletter.title}</h2>
                <p className="newsletter-desc">{content.newsletter.description}</p>
              </div>
              <div className="newsletter-action">
                <form
                  className="newsletter-form"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const formData = new FormData(e.currentTarget);
                    const email = String(formData.get("email") || "").trim();
                    if (!email) {
                      setNewsletterStatus("Please enter a valid email address.");
                      return;
                    }

                    setNewsletterStatus("Submitting...");
                    try {
                      const res = await fetch("/api/newsletter", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ email }),
                      });
                      const data = (await res.json()) as { ok: boolean; error?: string };
                      if (!res.ok || !data.ok) {
                        throw new Error(data.error || "Failed to subscribe.");
                      }
                      setNewsletterStatus("Thanks for subscribing! Check your inbox soon.");
                      e.currentTarget.reset();
                    } catch (error) {
                      setNewsletterStatus(
                        error instanceof Error ? error.message : "Failed to subscribe. Please try again."
                      );
                    }
                  }}
                >
                  <label className="visually-hidden" htmlFor="newsletter-email">
                    Email address
                  </label>
                  <input
                    id="newsletter-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    className="newsletter-input"
                    placeholder="Your email address"
                  />
                  <button type="submit" className="btn btn-primary newsletter-btn">
                    {content.newsletter.buttonLabel}
                  </button>
                </form>
                {newsletterStatus ? <p className="newsletter-status">{newsletterStatus}</p> : null}
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="faq">
          <div className="container">
            <div className="section-head reveal">
              <p className="eyebrow">FAQ</p>
              <h2>Frequently Asked Questions</h2>
            </div>
            <div className="faq-list">
              {content.faq.slice(0, 5).map((item, index) => (
                <details className="faq-item reveal" key={item.question}>
                  <summary className="faq-summary">
                    <span className="faq-summary-inner">
                      <span className="faq-index" aria-hidden>
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="faq-question">{item.question}</span>
                    </span>
                    <span className="faq-chevron-wrap" aria-hidden>
                      <IconFaqChevron className="faq-chevron" />
                    </span>
                  </summary>
                  <div className="faq-answer">
                    <p>{item.answer}</p>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="contact">
          <div className="container contact-grid">
            <div className="contact-info-panel reveal">
              <p className="eyebrow">Contact Us</p>
              <h2>{content.contact.title}</h2>
              <p className="contact-lead">{content.contact.description}</p>
              <ul className="contact-channels">
                <li>
                  <a className="contact-channel" href={`mailto:${content.contact.email}`}>
                    <span className="contact-channel-icon">
                      <IconMail />
                    </span>
                    <span className="contact-channel-body">
                      <span className="contact-channel-value">
                        Email: {content.contact.email}
                      </span>
                    </span>
                  </a>
                </li>
                <li>
                  <a
                    className="contact-channel"
                    href={`tel:${content.contact.phone.replace(/[^\d+]/g, "")}`}
                  >
                    <span className="contact-channel-icon">
                      <IconPhone />
                    </span>
                    <span className="contact-channel-body">
                      <span className="contact-channel-value">
                        Phone: {content.contact.phone}
                      </span>
                    </span>
                  </a>
                </li>
                <li>
                  <a
                    className="contact-channel"
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(content.contact.location)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span className="contact-channel-icon">
                      <IconMap />
                    </span>
                    <span className="contact-channel-body">
                      <span className="contact-channel-value">
                        Location: {content.contact.location}
                      </span>
                    </span>
                  </a>
                </li>
              </ul>
              <div className="contact-help-panel">
                <p className="contact-help-title">Quick Support</p>
                <ul className="contact-help-list">
                  <li>Response time: within 24 hours</li>
                  <li>Class guidance for IELTS and Spoken English</li>
                  <li>Admission help and payment verification support</li>
                </ul>
                <a
                  href={`https://wa.me/${content.branding.whatsappNumber}`}
                  className="btn btn-primary contact-help-whatsapp"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Chat on WhatsApp
                </a>
              </div>
            </div>
            <form
              id="contact-form"
              className="contact-form reveal"
              onSubmit={(e) => {
                e.preventDefault();
                alert("Message sent. We will get back to you shortly.");
              }}
            >
              <div className="contact-form-field">
                <label htmlFor="contact-name">Name</label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Your name"
                  required
                />
              </div>
              <div className="contact-form-row">
                <div className="contact-form-field">
                  <label htmlFor="contact-form-email">Your email</label>
                  <input
                    id="contact-form-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    required
                  />
                </div>
                <div className="contact-form-field">
                  <label htmlFor="contact-form-phone">Your phone</label>
                  <input
                    id="contact-form-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="Optional"
                  />
                </div>
              </div>
              <div className="contact-form-field">
                <label htmlFor="contact-subject">Subject</label>
                <input
                  id="contact-subject"
                  name="subject"
                  type="text"
                  autoComplete="off"
                  placeholder="e.g. IELTS speaking, class timing…"
                />
              </div>
              <div className="contact-form-field contact-form-field--grow">
                <label htmlFor="contact-message">Message</label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={4}
                  placeholder="Tell us your goal or question…"
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary contact-form-submit">
                Send Message
              </button>
              <div className="contact-form-social" aria-label="Social links">
                <p className="contact-form-social-title">Follow us</p>
                <div className="contact-form-social-links">
                  {content.footer.socialLinks.map((item) => {
                    const isExternal = /^https?:\/\//i.test(item.href);
                    return (
                      <a
                        key={item.label}
                        className="contact-social-btn"
                        href={item.href}
                        {...(isExternal
                          ? { target: "_blank", rel: "noopener noreferrer" }
                          : {})}
                      >
                        {item.label}
                      </a>
                    );
                  })}
                </div>
              </div>
            </form>
          </div>
        </section>
      </main>

      <ReadingAdPopup />

      <SiteFooter footer={content.footer} whatsappNumber={content.branding.whatsappNumber} />
    </>
  );
}
