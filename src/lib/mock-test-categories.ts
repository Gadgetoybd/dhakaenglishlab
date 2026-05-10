export const MOCK_TEST_CATEGORY_KEYS = ["reading", "listening", "writing", "spoken"] as const;

export type MockTestCategory = (typeof MOCK_TEST_CATEGORY_KEYS)[number];

/**
 * Skills surfaced in admin navigation and the public mock-test catalog.
 * Append `"listening"`, `"writing"`, or `"spoken"` when those builders are ready.
 */
export const MOCK_TEST_CATEGORIES_LIVE: readonly MockTestCategory[] = ["reading"];

export function isMockTestCategoryLive(value: MockTestCategory): boolean {
  return (MOCK_TEST_CATEGORIES_LIVE as readonly MockTestCategory[]).includes(value);
}

/** Admin + public labels (IELTS-style skills). */
export const MOCK_TEST_CATEGORY_LABELS: Record<MockTestCategory, string> = {
  reading: "Reading",
  listening: "Listening",
  writing: "Writing",
  spoken: "Speaking",
};

/** Short line for admin sidebar under each skill. */
export const MOCK_TEST_CATEGORY_ADMIN_HINT: Record<MockTestCategory, string> = {
  reading: "Passage-based questions — live now.",
  listening: "Audio and comprehension — coming soon.",
  writing: "Task 1 & 2 writing — coming soon.",
  spoken: "Speaking parts & cue cards — coming soon.",
};

/** Longer copy for mock-test overview / placeholder pages. */
export const MOCK_TEST_CATEGORY_ADMIN_HELP: Record<MockTestCategory, string> = {
  reading:
    "IELTS-style reading: passage on the left, questions on the right. MCQ, True/False/Not Given, gap-fill, and more. You can create and publish tests from the builder now.",
  listening:
    "Short audio clips, form filling, and multiple choice — practice answering from what you hear. Audio upload and a dedicated question builder will ship in a future update.",
  writing:
    "Task 1 (describe a graph/process/letter) and Task 2 (essay). Prompts, model answers, and submission tracking will be added in a later release.",
  spoken:
    "Parts 1–3: interview topics, long turn, and discussion. Recording flows and prompt sets will be added when this module goes live.",
};

export function isMockTestCategory(value: string): value is MockTestCategory {
  return (MOCK_TEST_CATEGORY_KEYS as readonly string[]).includes(value);
}

export function parseMockTestCategory(
  value: string | null | undefined,
  fallback: MockTestCategory = "reading"
): MockTestCategory {
  if (value && isMockTestCategory(value)) return value;
  return fallback;
}
