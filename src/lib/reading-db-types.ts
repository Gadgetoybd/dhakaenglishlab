import type { MockTestCategory } from "@/lib/mock-test-categories";

export type ReadingQuestionType =
  | "mcq"
  | "true_false_not_given"
  | "filling_the_gaps"
  | "note_completion"
  | "short_answer"
  | "matching";

export const READING_QUESTION_TYPES: ReadingQuestionType[] = [
  "mcq",
  "true_false_not_given",
  "filling_the_gaps",
  "note_completion",
  "short_answer",
  "matching",
];

export type ReadingTestSummary = {
  id: string;
  title: string;
  slug: string | null;
  is_published: boolean;
  mock_category: MockTestCategory;
  /** Public URL path to full-answer explanation PDF (e.g. /reading-tests/…pdf). */
  explanation_pdf_url: string;
};

export type ReadingPassagePublic = {
  id: string;
  test_id: string;
  title: string;
  passage_text: string;
  passage_image: string | null;
  order_no: number;
};

export type ReadingQuestionPublic = {
  id: string;
  passage_id: string;
  question_no: number;
  question_type: ReadingQuestionType;
  question_text: string;
  options: unknown;
  order_no: number;
};

export type ReadingQuestionAdmin = ReadingQuestionPublic & {
  correct_answer: string;
  explanation: string;
  /** Same value for questions created in one multi-gap admin popup (optional). */
  question_group_id?: string | null;
};

export type ReadingSessionPayload = {
  test: { id: string; title: string; slug: string | null; explanation_pdf_url: string };
  passages: ReadingPassagePublic[];
  questions: ReadingQuestionPublic[];
};

export type ReadingReviewItem = {
  question_id: string;
  passage_id: string;
  question_no: number;
  question_type: ReadingQuestionType;
  question_text: string;
  user_answer: string;
  correct_answer: string;
  explanation: string;
  is_correct: boolean;
};

/** Saved when a signed-in student submits a reading mock (dashboard history). */
export type ReadingStudentMockSubmission = {
  id: string;
  created_at: string;
  test_id: string;
  test_title: string;
  correct_count: number;
  total: number;
  time_taken_seconds: number | null;
};

/** Published mock with saved answers but not finished / not submitted yet (dashboard “continue”). */
export type ReadingStudentMockInProgress = {
  test_id: string;
  test_title: string;
  answered_count: number;
  total_questions: number;
};
