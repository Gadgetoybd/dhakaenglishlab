import type {
  MockAttemptAnswer,
  MockAttemptSectionResult,
  MockBandMappingItem,
  MockTestDefinition,
  MockTestQuestion,
  MockTestQuestionGroup,
  MockTestQuestionType,
  MockTestSection,
} from "@/lib/types";

const OBJECTIVE_TYPES: MockTestQuestionType[] = [
  "mcq",
  "mcq_single",
  "mcq_multi",
  "short_text",
  "true_false_not_given",
  "yes_no_not_given",
  "gap_fill",
  "paragraph_matching",
  "matching_people",
  "matching_headings",
];

function normalizeText(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"');
}

function normalizeMultiSelect(value: string) {
  return value
    .split(",")
    .map((part) => normalizeText(part))
    .filter(Boolean)
    .sort()
    .join(",");
}

function isObjective(question: MockTestQuestion) {
  return OBJECTIVE_TYPES.includes(question.type);
}

function expectedFor(question: MockTestQuestion): string | undefined {
  return question.correctAnswer?.trim() || undefined;
}

function answersMatch(question: MockTestQuestion, expected: string, given: string) {
  if (question.type === "mcq_multi") {
    return normalizeMultiSelect(given) === normalizeMultiSelect(expected);
  }
  const candidates = [expected, ...(question.acceptedAnswers || [])].map((s) => normalizeText(s));
  return candidates.includes(normalizeText(given));
}

/**
 * Returns the canonical, ordered list of questions inside a question group.
 * Prefers `stages[*].questions` when present (new admin layout); falls back to
 * the flat `questions[]` for legacy / single-stage groups.
 */
export function getGroupQuestions(group: MockTestQuestionGroup): MockTestQuestion[] {
  if (group.stages && group.stages.length > 0) {
    return group.stages.flatMap((stage) => stage.questions);
  }
  return group.questions || [];
}

function flattenSectionQuestions(section: MockTestSection): MockTestQuestion[] {
  if (section.questionGroups && section.questionGroups.length > 0) {
    return section.questionGroups.flatMap((group) => getGroupQuestions(group));
  }
  return section.questions || [];
}

function resolveBand(rawScore: number, map?: MockBandMappingItem[]) {
  if (!map || map.length === 0) return undefined;
  const sorted = [...map].sort((a, b) => a.minRawScore - b.minRawScore);
  let band = sorted[0]?.band;
  for (const item of sorted) {
    if (rawScore >= item.minRawScore) band = item.band;
  }
  return band;
}

function scoreObjectiveSection(section: MockTestSection, answersByQuestionId: Map<string, string>) {
  let earnedMarks = 0;
  let totalMarks = 0;
  let correctCount = 0;
  let totalQuestions = 0;

  for (const question of flattenSectionQuestions(section)) {
    if (!isObjective(question)) continue;
    const expected = expectedFor(question);
    if (!expected) continue;

    totalQuestions += 1;
    const marks = Math.max(1, question.marks || 1);
    totalMarks += marks;
    const answer = answersByQuestionId.get(question.id);
    if (!answer) continue;
    if (answersMatch(question, expected, answer)) {
      correctCount += 1;
      earnedMarks += marks;
    }
  }

  return { earnedMarks, totalMarks, correctCount, totalQuestions };
}

export function scoreMockTest(test: MockTestDefinition, answers: MockAttemptAnswer[]): {
  sectionResults: MockAttemptSectionResult[];
  totalEarnedMarks: number;
  totalMarks: number;
} {
  const answersByQuestionId = new Map(answers.map((item) => [item.questionId, item.value]));
  const sectionResults: MockAttemptSectionResult[] = [];
  let totalEarnedMarks = 0;
  let totalMarks = 0;

  for (const section of test.sections) {
    if (section.type === "writing" || section.type === "speaking") {
      const flat = flattenSectionQuestions(section);
      sectionResults.push({
        sectionId: section.id,
        sectionType: section.type,
        earnedMarks: 0,
        totalMarks: 0,
        correctCount: 0,
        totalQuestions: flat.length,
        reviewStatus: "pending_review",
      });
      continue;
    }

    const score = scoreObjectiveSection(section, answersByQuestionId);
    const band =
      section.type === "reading"
        ? resolveBand(score.earnedMarks, test.readingBandMap)
        : resolveBand(score.earnedMarks, test.listeningBandMap);

    sectionResults.push({
      sectionId: section.id,
      sectionType: section.type,
      earnedMarks: score.earnedMarks,
      totalMarks: score.totalMarks,
      correctCount: score.correctCount,
      totalQuestions: score.totalQuestions,
      band,
    });
    totalEarnedMarks += score.earnedMarks;
    totalMarks += score.totalMarks;
  }

  return { sectionResults, totalEarnedMarks, totalMarks };
}

/**
 * Helper: returns flat list of questions for a section, preferring groups.
 * Useful for UI rendering and answer-sheet display.
 */
export function getSectionQuestions(section: MockTestSection): MockTestQuestion[] {
  return flattenSectionQuestions(section);
}

/**
 * Helper: checks if a single answer is correct (used by Result page to render the
 * student's answer alongside the expected answer).
 */
export function isAnswerCorrect(question: MockTestQuestion, given: string | undefined) {
  if (!given) return false;
  if (!isObjective(question)) return false;
  const expected = expectedFor(question);
  if (!expected) return false;
  return answersMatch(question, expected, given);
}
