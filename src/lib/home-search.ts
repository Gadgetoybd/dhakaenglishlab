import type { ReadingTestSummary } from "@/lib/reading-db-types";
import type { LiveCourse, SiteContent } from "@/lib/types";

export type HomeSearchResult = {
  id: string;
  title: string;
  snippet: string;
  category: string;
  targetId: string;
  href?: string;
};

type HomeSearchEntry = HomeSearchResult & {
  haystack: string;
  keywords: string[];
};

function normalizeForSearch(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

function termMatches(haystack: string, term: string): boolean {
  if (!term) return false;
  if (haystack.includes(term)) return true;
  if (term.endsWith("s") && term.length > 3 && haystack.includes(term.slice(0, -1))) return true;
  if (!term.endsWith("s") && haystack.includes(`${term}s`)) return true;
  return false;
}

function titleToSearchKeywords(title: string): string[] {
  return title
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2);
}

export function buildHomeSearchIndex(
  content: SiteContent,
  liveCourses: LiveCourse[],
  skillTracks: string[],
  navLinks: { label: string; href: string }[] = [],
  publishedTests: Pick<ReadingTestSummary, "id" | "title" | "slug">[] = []
): HomeSearchEntry[] {
  const entries: HomeSearchEntry[] = [];

  const push = (item: Omit<HomeSearchEntry, "haystack" | "keywords"> & {
    extra?: string;
    keywords?: string[];
  }) => {
    const keywords = (item.keywords ?? []).map(normalizeForSearch);
    const haystack = normalizeForSearch(
      [item.title, item.snippet, item.category, item.extra ?? "", ...keywords].join(" ")
    );
    entries.push({ ...item, keywords, haystack });
  };

  push({
    id: "reading-page",
    title: "Reading",
    snippet: "Open the IELTS reading hub — passages, practice, and study tools.",
    category: "Reading",
    targetId: "categories",
    href: "/reading",
    keywords: ["reading", "read", "ielts reading", "passage", "passages", "ielts", "practice reading"],
  });

  push({
    id: "mock-tests-page",
    title: "Mock Test",
    snippet: "IELTS-style timed reading mock tests with questions and review.",
    category: "Mock test",
    targetId: "mock-tests",
    href: "/mock-tests",
    keywords: ["mock", "mock test", "mock tests", "reading mock", "exam", "timed test", "practice test"],
  });

  for (const link of navLinks) {
    const label = link.label.trim();
    const href = link.href.trim();
    if (!label || !href.startsWith("/") || href === "/") continue;
    const lower = label.toLowerCase();
    if (lower === "home" || lower === "logout" || lower === "dashboard") continue;
    push({
      id: `nav-${href}`,
      title: label,
      snippet: `Go to ${label} on Dhaka English Lab.`,
      category: "Menu",
      targetId: "categories",
      href,
      keywords: [lower, lower.replace(/\s+/g, "")],
    });
  }

  push({
    id: "hero",
    title: content.hero.title,
    snippet: content.hero.subtitle,
    category: "Home",
    targetId: "home",
    extra: [content.hero.eyebrow, ...content.hero.badges].join(" "),
    keywords: ["ielts", "english", "learn"],
  });

  for (const item of content.hero.focusItems) {
    push({
      id: `hero-focus-${item}`,
      title: item,
      snippet: content.hero.focusTitle,
      category: "Today's focus",
      targetId: "home",
    });
  }

  push({
    id: "reading-hub",
    title: "IELTS Reading",
    snippet: "Practice passages, mock tests, and reading lessons.",
    category: "Reading",
    targetId: "categories",
    href: "/reading",
    keywords: ["reading", "ielts reading", "passage"],
  });

  push({
    id: "mock-tests",
    title: "Reading mock tests",
    snippet: "Timed IELTS-style reading practice with questions.",
    category: "Mock test",
    targetId: "mock-tests",
    href: "/mock-tests",
    keywords: ["mock", "mock test", "reading mock", "timed"],
  });

  for (const track of skillTracks) {
    const isReading = track.toLowerCase() === "reading";
    push({
      id: `track-${track}`,
      title: track,
      snippet: isReading
        ? "Core skill — open IELTS reading practice and mock tests."
        : "Core IELTS skill area on Dhaka English Lab.",
      category: "Skill",
      targetId: "categories",
      href: isReading ? "/reading" : undefined,
      keywords: isReading ? ["reading", "ielts reading"] : [track.toLowerCase()],
    });
  }

  for (const lesson of content.featuredLessons) {
    push({
      id: `lesson-${lesson.title}`,
      title: lesson.title,
      snippet: lesson.description,
      category: "Lesson",
      targetId: "lessons",
      href: lesson.link.startsWith("#") ? undefined : lesson.link,
    });
  }

  for (const course of liveCourses) {
    push({
      id: `live-${course.id}`,
      title: course.title,
      snippet: [course.description, course.schedule_summary].filter(Boolean).join(" · "),
      category: "Live course",
      targetId: "live-courses",
      href: course.accepting_admissions ? `/admission?liveCourse=${course.id}` : undefined,
    });
  }

  for (const item of content.whyChoose) {
    push({
      id: `why-${item.title}`,
      title: item.title,
      snippet: item.description,
      category: "Why choose us",
      targetId: "why-us",
    });
  }

  for (const item of content.testimonials) {
    push({
      id: `testimonial-${item.name}`,
      title: item.name,
      snippet: item.quote,
      category: "Testimonial",
      targetId: "testimonials",
    });
  }

  for (const item of content.faq) {
    push({
      id: `faq-${item.question}`,
      title: item.question,
      snippet: item.answer,
      category: "FAQ",
      targetId: "faq",
      keywords: ["faq", "question"],
    });
  }

  for (const item of content.blogs) {
    push({
      id: `blog-${item.title}`,
      title: item.title,
      snippet: item.excerpt,
      category: "Blog",
      targetId: "home",
    });
  }

  push({
    id: "admission",
    title: "Admission & payment",
    snippet: "Apply for live courses with payment verification.",
    category: "Admission",
    targetId: "live-courses",
    href: "/admission",
    keywords: ["admission", "payment", "enroll"],
  });

  push({
    id: "contact",
    title: content.contact.title,
    snippet: [content.contact.description, content.contact.email, content.contact.phone].join(" · "),
    category: "Contact",
    targetId: "contact",
  });

  for (const test of publishedTests) {
    const title = test.title.trim();
    if (!title) continue;
    const slugWords = test.slug ? test.slug.replace(/-/g, " ") : "";
    push({
      id: `published-test-${test.id}`,
      title,
      snippet: "Published reading mock test — start practice with passage and questions.",
      category: "Published mock test",
      targetId: "mock-tests",
      href: `/mock-tests/${test.id}`,
      keywords: [...titleToSearchKeywords(title), slugWords, "cambridge", "ielts", "reading", "passage", "mock"],
      extra: slugWords,
    });
  }

  const seen = new Set<string>();
  return entries.filter((e) => {
    const key = `${e.title}|${e.href ?? ""}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function queryBoost(entry: HomeSearchEntry, query: string): number {
  let boost = 0;
  const q = normalizeForSearch(query);
  if (/\b(read|reading)\b/.test(q)) {
    if (entry.id === "reading-page" || entry.id === "reading-hub" || entry.href === "/reading") {
      boost += 100;
    }
  }
  if (/\bmock\b/.test(q) || /\bmock\s*test/.test(q)) {
    if (entry.id === "mock-tests-page" || entry.id === "mock-tests" || entry.href === "/mock-tests") {
      boost += 100;
    }
  }
  if (entry.href === "/reading" && q === "reading") boost += 50;
  if (entry.href === "/mock-tests" && (q.includes("mock") || q.includes("test"))) boost += 40;
  if (entry.id.startsWith("published-test-")) {
    const terms = q.split(/\s+/).filter(Boolean);
    if (entry.title.toLowerCase().includes(q)) boost += 90;
    else if (terms.length > 0 && terms.every((t) => termMatches(entry.haystack, t))) boost += 70;
  }
  return boost;
}

export function searchHomeIndex(index: HomeSearchEntry[], query: string): HomeSearchResult[] {
  const q = normalizeForSearch(query);
  if (!q) return [];

  const terms = q.split(/\s+/).filter(Boolean);
  const scored = index
    .map((entry) => {
      let score = queryBoost(entry, q);

      if (entry.haystack.includes(q)) score += 12;

      for (const kw of entry.keywords) {
        if (kw === q || kw.includes(q) || q.includes(kw)) score += 8;
      }

      for (const term of terms) {
        if (termMatches(entry.haystack, term)) score += 2;
        if (termMatches(entry.title.toLowerCase(), term)) score += 4;
        if (termMatches(entry.category.toLowerCase(), term)) score += 2;
        for (const kw of entry.keywords) {
          if (termMatches(kw, term)) score += 5;
        }
      }

      return { entry, score };
    })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title));

  return scored.map(({ entry }) => {
    const { haystack: _h, keywords: _k, ...result } = entry;
    return result;
  });
}
