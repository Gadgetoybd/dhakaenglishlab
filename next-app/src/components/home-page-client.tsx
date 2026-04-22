"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { skillTracksForDisplay } from "@/lib/skill-tracks";
import type { SiteContent } from "@/lib/types";

type Props = {
  content: SiteContent;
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

export default function HomePageClient({ content }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [introSplash, setIntroSplash] = useState<"enter" | "leave" | "off">("enter");
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("del-theme") === "dark";
  });

  const tracks = useMemo(() => skillTracksForDisplay(content.skillTracks || []), [content.skillTracks]);

  useEffect(() => {
    if (introSplash === "off") {
      document.body.style.overflow = "";
      return;
    }
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [introSplash]);

  useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      window.setTimeout(() => setIntroSplash("off"), 0);
      return;
    }
    const leave = window.setTimeout(() => setIntroSplash("leave"), 1580);
    const off = window.setTimeout(() => setIntroSplash("off"), 2120);
    return () => {
      window.clearTimeout(leave);
      window.clearTimeout(off);
    };
  }, []);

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

  const handleSearch = (query: string) => {
    const cleanQuery = query.trim().toLowerCase();
    if (!cleanQuery) return;
    const cards = Array.from(
      document.querySelectorAll<HTMLElement>(".card, .lesson-card, .testimonial-card")
    );
    const found = cards.find((card) => card.textContent?.toLowerCase().includes(cleanQuery));
    if (!found) return alert("No matching lessons found yet. Try another keyword.");
    found.scrollIntoView({ behavior: "smooth", block: "center" });
    found.style.outline = "2px solid var(--primary)";
    window.setTimeout(() => {
      found.style.outline = "";
    }, 1200);
  };

  return (
    <>
      {introSplash !== "off" ? (
        <div
          className={`intro-splash${introSplash === "leave" ? " intro-splash--leave" : ""}`}
          aria-hidden="true"
        >
          <div className="intro-splash-glow" />
          <div className="intro-splash-panel">
            <Image
              src="/logo.png"
              alt=""
              width={52}
              height={52}
              className="intro-splash-logo"
              priority
            />
            <div className="intro-splash-accent" />
            <p className="intro-splash-brand">
              {content.branding.siteName.split(/\s+/).filter(Boolean).map((word, i, arr) => (
                <span
                  key={`${i}-${word}`}
                  className="intro-splash-word"
                  style={{ animationDelay: `${0.05 + i * 0.085}s` }}
                >
                  {word}
                  {i < arr.length - 1 ? "\u00a0" : ""}
                </span>
              ))}
            </p>
            <p className="intro-splash-tagline">{content.hero.eyebrow}</p>
          </div>
        </div>
      ) : null}

      <header className="header" id="top">
        <nav className="navbar container">
          <a href="#top" className="logo" aria-label="Dhaka English Lab home">
            <Image
              src="/logo.png"
              alt="Dhaka English Lab logo"
              className="logo-mark"
              width={92}
              height={92}
              priority
            />
          </a>
          <button
            className="menu-toggle"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((p) => !p)}
          >
            <span />
            <span />
            <span />
          </button>

          <div className={`nav-panel ${menuOpen ? "open" : ""}`}>
            <ul className="nav-links">
              <li>
                <a href="#home" onClick={() => setMenuOpen(false)}>
                  Home
                </a>
              </li>
              <li>
                <a href="#lessons" onClick={() => setMenuOpen(false)}>
                  Course
                </a>
              </li>
              <li>
                <a href="#contact" onClick={() => setMenuOpen(false)}>
                  Contact
                </a>
              </li>
              <li>
                <a href="#admission" onClick={() => setMenuOpen(false)}>
                  Admission
                </a>
              </li>
            </ul>
            <div className="nav-actions">
              <input
                type="search"
                className="search-input"
                placeholder="Search lessons..."
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSearch((e.target as HTMLInputElement).value);
                  }
                }}
              />
              <button className="theme-toggle" aria-label="Toggle dark mode" onClick={toggleTheme}>
                <span className="theme-icon">{isDark ? "☀️" : "🌙"}</span>
              </button>
            </div>
          </div>
        </nav>
      </header>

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
                <a href={content.hero.ctaSecondary.href} className="btn btn-secondary">
                  {content.hero.ctaSecondary.label}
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
                  {content.hero.focusItems.length} focus areas
                </span>
              </div>
              <ul className="hero-card-list">
                {content.hero.focusItems.map((item) => (
                  <li key={item}>
                    <span className="hero-card-check" aria-hidden />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <a href={content.hero.focusLink.href} className="hero-card-cta">
                {content.hero.focusLink.label}
              </a>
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
                </article>
              ))}
            </div>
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
                  onSubmit={(e) => {
                    e.preventDefault();
                    alert("Thanks for subscribing! Check your inbox soon.");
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
            </div>
            <form
              id="admission"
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

      <footer className="footer">
        <div className="container footer-grid">
          <div>
            <h3>{content.footer.brandName}</h3>
            <p>{content.footer.about}</p>
          </div>
          <div>
            <h4>Quick Links</h4>
            <ul>
              {content.footer.quickLinks.map((item) => (
                <li key={item.label}>
                  <a href={item.href}>{item.label}</a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4>Social</h4>
            <ul>
              {content.footer.socialLinks.map((item) => (
                <li key={item.label}>
                  <a href={item.href}>{item.label}</a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </footer>

      <a
        href={`https://wa.me/${content.branding.whatsappNumber}`}
        className="whatsapp-btn"
        aria-label="Chat on WhatsApp"
        target="_blank"
        rel="noopener noreferrer"
      >
        WhatsApp
      </a>
    </>
  );
}
