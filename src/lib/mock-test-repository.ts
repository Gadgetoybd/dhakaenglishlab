import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { getSiteContent, saveSiteContent } from "@/lib/content-repository";
import { scoreMockTest } from "@/lib/mock-test-scoring";
import type { MockAttemptAnswer, MockTestAttempt, MockTestDefinition } from "@/lib/types";

const ATTEMPTS_FILE_PATH = path.join(process.cwd(), "data", "mock-test-attempts.local.json");

type AttemptsStore = {
  attempts: MockTestAttempt[];
};

function nowIso() {
  return new Date().toISOString();
}

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

async function readAttemptsStore(): Promise<AttemptsStore> {
  try {
    const raw = await readFile(ATTEMPTS_FILE_PATH, "utf8");
    const parsed = JSON.parse(raw) as AttemptsStore;
    return { attempts: parsed.attempts || [] };
  } catch {
    return { attempts: [] };
  }
}

async function writeAttemptsStore(store: AttemptsStore) {
  await mkdir(path.dirname(ATTEMPTS_FILE_PATH), { recursive: true });
  await writeFile(ATTEMPTS_FILE_PATH, JSON.stringify(store, null, 2), "utf8");
}

function sanitizeAttemptAnswers(answers: MockAttemptAnswer[]) {
  return answers
    .filter((item) => item.questionId?.trim())
    .map((item) => ({ questionId: item.questionId.trim(), value: String(item.value || "") }));
}

export async function listPublishedMockTests() {
  const content = await getSiteContent();
  return (content.mockTests || []).filter((item) => item.isPublished);
}

export async function listAllMockTests() {
  const content = await getSiteContent();
  return content.mockTests || [];
}

export async function getMockTestByIdOrSlug(idOrSlug: string) {
  const content = await getSiteContent();
  return (content.mockTests || []).find((item) => item.id === idOrSlug || item.slug === idOrSlug);
}

export async function saveMockTests(tests: MockTestDefinition[]) {
  const content = await getSiteContent();
  return saveSiteContent({
    ...content,
    mockTests: tests,
  });
}

export async function createMockTestAttempt(testId: string, studentId: number) {
  const test = await getMockTestByIdOrSlug(testId);
  if (!test) throw new Error("Mock test not found.");
  if (!test.isPublished) throw new Error("This mock test is not published yet.");

  const store = await readAttemptsStore();
  const now = Date.now();
  const existing = store.attempts.find(
    (item) =>
      item.testId === test.id &&
      item.studentId === studentId &&
      item.status === "in_progress" &&
      new Date(item.expiresAt).getTime() > now
  );
  if (existing) return existing;

  const startedAt = new Date(now);
  const expiresAt = new Date(now + test.totalDurationMinutes * 60 * 1000);
  const attempt: MockTestAttempt = {
    id: createId("attempt"),
    testId: test.id,
    studentId,
    startedAt: startedAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
    status: "in_progress",
    answers: [],
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  store.attempts.unshift(attempt);
  await writeAttemptsStore(store);
  return attempt;
}

export async function getMockTestAttemptById(attemptId: string) {
  const store = await readAttemptsStore();
  return store.attempts.find((item) => item.id === attemptId) || null;
}

export async function listStudentMockTestAttempts(studentId: number) {
  const store = await readAttemptsStore();
  return store.attempts
    .filter((item) => item.studentId === studentId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function listAllMockTestAttempts() {
  const store = await readAttemptsStore();
  return [...store.attempts].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function submitMockTestAttempt(params: {
  attemptId: string;
  studentId: number;
  answers: MockAttemptAnswer[];
  autoSubmit?: boolean;
}) {
  const store = await readAttemptsStore();
  const index = store.attempts.findIndex((item) => item.id === params.attemptId);
  if (index < 0) throw new Error("Attempt not found.");
  const current = store.attempts[index];
  if (current.studentId !== params.studentId) throw new Error("Unauthorized attempt access.");
  if (current.status !== "in_progress") return current;

  const test = await getMockTestByIdOrSlug(current.testId);
  if (!test) throw new Error("Mock test not found.");

  const normalizedAnswers = sanitizeAttemptAnswers(params.answers || []);
  const score = scoreMockTest(test, normalizedAnswers);
  const updated: MockTestAttempt = {
    ...current,
    answers: normalizedAnswers,
    status: params.autoSubmit ? "auto_submitted" : "submitted",
    submittedAt: nowIso(),
    updatedAt: nowIso(),
    sectionResults: score.sectionResults,
    totalEarnedMarks: score.totalEarnedMarks,
    totalMarks: score.totalMarks,
  };
  store.attempts[index] = updated;
  await writeAttemptsStore(store);
  return updated;
}

export async function saveMockTestAttemptAnswers(params: {
  attemptId: string;
  studentId: number;
  answers: MockAttemptAnswer[];
}) {
  const store = await readAttemptsStore();
  const index = store.attempts.findIndex((item) => item.id === params.attemptId);
  if (index < 0) throw new Error("Attempt not found.");
  const current = store.attempts[index];
  if (current.studentId !== params.studentId) throw new Error("Unauthorized attempt access.");
  if (current.status !== "in_progress") return current;

  const updated: MockTestAttempt = {
    ...current,
    answers: sanitizeAttemptAnswers(params.answers || []),
    updatedAt: nowIso(),
  };
  store.attempts[index] = updated;
  await writeAttemptsStore(store);
  return updated;
}

export async function reviewMockTestAttemptSection(params: {
  attemptId: string;
  sectionId: string;
  reviewedScore: number;
  reviewedBand?: number;
  reviewNote?: string;
  reviewedBy: string;
}) {
  const store = await readAttemptsStore();
  const index = store.attempts.findIndex((item) => item.id === params.attemptId);
  if (index < 0) throw new Error("Attempt not found.");
  const current = store.attempts[index];
  if (current.status === "in_progress") throw new Error("Attempt must be submitted before review.");
  if (!current.sectionResults || current.sectionResults.length === 0) {
    throw new Error("No section results found.");
  }

  let changed = false;
  const nextResults = current.sectionResults.map((section) => {
    if (section.sectionId !== params.sectionId) return section;
    changed = true;
    return {
      ...section,
      reviewStatus: "reviewed" as const,
      reviewedScore: params.reviewedScore,
      reviewedBand: params.reviewedBand,
      reviewNote: params.reviewNote || "",
      reviewedBy: params.reviewedBy,
    };
  });
  if (!changed) throw new Error("Section not found in this attempt.");

  const objectiveEarned = nextResults
    .filter((section) => section.sectionType === "reading" || section.sectionType === "listening")
    .reduce((sum, section) => sum + Number(section.earnedMarks || 0), 0);
  const reviewedEarned = nextResults
    .filter((section) => section.sectionType === "writing" || section.sectionType === "speaking")
    .reduce((sum, section) => sum + Number(section.reviewedScore || 0), 0);
  const totalEarnedMarks = objectiveEarned + reviewedEarned;

  const updated: MockTestAttempt = {
    ...current,
    sectionResults: nextResults,
    totalEarnedMarks,
    updatedAt: nowIso(),
  };
  store.attempts[index] = updated;
  await writeAttemptsStore(store);
  return updated;
}
