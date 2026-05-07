import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { getSiteContent, saveSiteContent } from "@/lib/content-repository";
import { scoreMockTest } from "@/lib/mock-test-scoring";
import { getSupabaseServerClient } from "@/lib/supabase-server";
import { getWritableFilePath } from "@/lib/writable-data-dir";
import type {
  MockAttemptAnswer,
  MockAttemptSectionResult,
  MockTestAttempt,
  MockTestDefinition,
} from "@/lib/types";

/**
 * Mock test attempts repository.
 *
 * Persistence strategy:
 * 1. Try Supabase first (`mock_test_attempts` table — see SQL below).
 * 2. Fall back to a local JSON file for local dev / Supabase outage.
 *    On serverless platforms the file path is auto-redirected to `/tmp`
 *    so writes don't crash the read-only `/var/task` bundle.
 *
 * Suggested Supabase table:
 *   create table public.mock_test_attempts (
 *     id text primary key,
 *     test_id text not null,
 *     student_id bigint not null,
 *     started_at timestamptz not null,
 *     submitted_at timestamptz,
 *     expires_at timestamptz not null,
 *     status text not null default 'in_progress',
 *     answers jsonb not null default '[]'::jsonb,
 *     section_results jsonb,
 *     total_earned_marks numeric,
 *     total_marks numeric,
 *     created_at timestamptz default now(),
 *     updated_at timestamptz default now()
 *   );
 *   create index if not exists mock_test_attempts_student_idx
 *     on public.mock_test_attempts (student_id);
 *   create index if not exists mock_test_attempts_test_idx
 *     on public.mock_test_attempts (test_id);
 */

const ATTEMPTS_FILE_PATH = getWritableFilePath("mock-test-attempts.local.json");

const SELECT_COLUMNS =
  "id,test_id,student_id,started_at,submitted_at,expires_at,status,answers,section_results,total_earned_marks,total_marks,created_at,updated_at";

type AttemptsStore = {
  attempts: MockTestAttempt[];
};

type AttemptRow = {
  id: string;
  test_id: string;
  student_id: number;
  started_at: string;
  submitted_at: string | null;
  expires_at: string;
  status: MockTestAttempt["status"];
  answers: MockAttemptAnswer[] | null;
  section_results: MockAttemptSectionResult[] | null;
  total_earned_marks: number | null;
  total_marks: number | null;
  created_at: string;
  updated_at: string;
};

function nowIso() {
  return new Date().toISOString();
}

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function rowToAttempt(row: AttemptRow): MockTestAttempt {
  return {
    id: row.id,
    testId: row.test_id,
    studentId: row.student_id,
    startedAt: row.started_at,
    submittedAt: row.submitted_at ?? undefined,
    expiresAt: row.expires_at,
    status: row.status,
    answers: row.answers ?? [],
    sectionResults: row.section_results ?? undefined,
    totalEarnedMarks: row.total_earned_marks ?? undefined,
    totalMarks: row.total_marks ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function attemptToInsertRow(attempt: MockTestAttempt) {
  return {
    id: attempt.id,
    test_id: attempt.testId,
    student_id: attempt.studentId,
    started_at: attempt.startedAt,
    submitted_at: attempt.submittedAt ?? null,
    expires_at: attempt.expiresAt,
    status: attempt.status,
    answers: attempt.answers ?? [],
    section_results: attempt.sectionResults ?? null,
    total_earned_marks: attempt.totalEarnedMarks ?? null,
    total_marks: attempt.totalMarks ?? null,
    created_at: attempt.createdAt,
    updated_at: attempt.updatedAt,
  };
}

function attemptToUpdateRow(attempt: MockTestAttempt) {
  return {
    submitted_at: attempt.submittedAt ?? null,
    status: attempt.status,
    answers: attempt.answers ?? [],
    section_results: attempt.sectionResults ?? null,
    total_earned_marks: attempt.totalEarnedMarks ?? null,
    total_marks: attempt.totalMarks ?? null,
    updated_at: attempt.updatedAt,
  };
}

async function readLocalAttempts(): Promise<AttemptsStore> {
  try {
    const raw = await readFile(ATTEMPTS_FILE_PATH, "utf8");
    const parsed = JSON.parse(raw) as AttemptsStore;
    return { attempts: parsed.attempts || [] };
  } catch {
    return { attempts: [] };
  }
}

async function writeLocalAttempts(store: AttemptsStore) {
  try {
    await mkdir(path.dirname(ATTEMPTS_FILE_PATH), { recursive: true });
    await writeFile(ATTEMPTS_FILE_PATH, JSON.stringify(store, null, 2), "utf8");
  } catch (err) {
    // Local persistence is best-effort. On read-only filesystems we silently
    // skip the write rather than crashing the request — Supabase remains the
    // source of truth in production.
    console.warn("[mock-test-repository] local persistence skipped:", err);
  }
}

function sanitizeAttemptAnswers(answers: MockAttemptAnswer[]) {
  return answers
    .filter((item) => item.questionId?.trim())
    .map((item) => ({ questionId: item.questionId.trim(), value: String(item.value || "") }));
}

/* ---------------------------- Supabase helpers ---------------------------- */

async function supabaseInsertAttempt(attempt: MockTestAttempt): Promise<MockTestAttempt | null> {
  try {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("mock_test_attempts")
      .insert(attemptToInsertRow(attempt))
      .select(SELECT_COLUMNS)
      .single<AttemptRow>();
    if (error || !data) return null;
    return rowToAttempt(data);
  } catch {
    return null;
  }
}

async function supabaseUpdateAttempt(attempt: MockTestAttempt): Promise<MockTestAttempt | null> {
  try {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("mock_test_attempts")
      .update(attemptToUpdateRow(attempt))
      .eq("id", attempt.id)
      .select(SELECT_COLUMNS)
      .single<AttemptRow>();
    if (error || !data) return null;
    return rowToAttempt(data);
  } catch {
    return null;
  }
}

async function supabaseFindActiveAttempt(
  testId: string,
  studentId: number
): Promise<MockTestAttempt | null> {
  try {
    const supabase = getSupabaseServerClient();
    const nowStr = nowIso();
    const { data, error } = await supabase
      .from("mock_test_attempts")
      .select(SELECT_COLUMNS)
      .eq("test_id", testId)
      .eq("student_id", studentId)
      .eq("status", "in_progress")
      .gt("expires_at", nowStr)
      .order("created_at", { ascending: false })
      .limit(1)
      .returns<AttemptRow[]>();
    if (error || !data || data.length === 0) return null;
    return rowToAttempt(data[0]);
  } catch {
    return null;
  }
}

async function supabaseGetAttemptById(id: string): Promise<MockTestAttempt | null> {
  try {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("mock_test_attempts")
      .select(SELECT_COLUMNS)
      .eq("id", id)
      .single<AttemptRow>();
    if (error || !data) return null;
    return rowToAttempt(data);
  } catch {
    return null;
  }
}

async function supabaseListAttempts(filter?: {
  studentId?: number;
}): Promise<MockTestAttempt[] | null> {
  try {
    const supabase = getSupabaseServerClient();
    let query = supabase
      .from("mock_test_attempts")
      .select(SELECT_COLUMNS)
      .order("created_at", { ascending: false });
    if (typeof filter?.studentId === "number") {
      query = query.eq("student_id", filter.studentId);
    }
    const { data, error } = await query.returns<AttemptRow[]>();
    if (error || !data) return null;
    return data.map(rowToAttempt);
  } catch {
    return null;
  }
}

/* ---------------------------- Public mock tests --------------------------- */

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

/* ---------------------------- Attempts API -------------------------------- */

export async function createMockTestAttempt(testId: string, studentId: number) {
  const test = await getMockTestByIdOrSlug(testId);
  if (!test) throw new Error("Mock test not found.");
  if (!test.isPublished) throw new Error("This mock test is not published yet.");

  const existingFromSupabase = await supabaseFindActiveAttempt(test.id, studentId);
  if (existingFromSupabase) return existingFromSupabase;

  const localStore = await readLocalAttempts();
  const now = Date.now();
  const localExisting = localStore.attempts.find(
    (item) =>
      item.testId === test.id &&
      item.studentId === studentId &&
      item.status === "in_progress" &&
      new Date(item.expiresAt).getTime() > now
  );
  if (localExisting) {
    // Try to migrate this attempt to Supabase if it isn't there.
    const inserted = await supabaseInsertAttempt(localExisting);
    return inserted ?? localExisting;
  }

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

  const inserted = await supabaseInsertAttempt(attempt);
  if (inserted) return inserted;

  // Supabase unavailable — fall back to local persistence.
  localStore.attempts.unshift(attempt);
  await writeLocalAttempts(localStore);
  return attempt;
}

export async function getMockTestAttemptById(attemptId: string) {
  const fromSupabase = await supabaseGetAttemptById(attemptId);
  if (fromSupabase) return fromSupabase;
  const store = await readLocalAttempts();
  return store.attempts.find((item) => item.id === attemptId) || null;
}

export async function listStudentMockTestAttempts(studentId: number) {
  const fromSupabase = await supabaseListAttempts({ studentId });
  if (fromSupabase) {
    return fromSupabase.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }
  const store = await readLocalAttempts();
  return store.attempts
    .filter((item) => item.studentId === studentId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function listAllMockTestAttempts() {
  const fromSupabase = await supabaseListAttempts();
  if (fromSupabase) {
    return fromSupabase.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }
  const store = await readLocalAttempts();
  return [...store.attempts].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function submitMockTestAttempt(params: {
  attemptId: string;
  studentId: number;
  answers: MockAttemptAnswer[];
  autoSubmit?: boolean;
}) {
  const current =
    (await supabaseGetAttemptById(params.attemptId)) ??
    (await readLocalAttempts()).attempts.find((item) => item.id === params.attemptId) ??
    null;
  if (!current) throw new Error("Attempt not found.");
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

  const supaUpdated = await supabaseUpdateAttempt(updated);
  if (supaUpdated) {
    // Best-effort cleanup of any stale local copy.
    await syncLocalAttempt(supaUpdated);
    return supaUpdated;
  }

  await syncLocalAttempt(updated);
  return updated;
}

export async function saveMockTestAttemptAnswers(params: {
  attemptId: string;
  studentId: number;
  answers: MockAttemptAnswer[];
}) {
  const current =
    (await supabaseGetAttemptById(params.attemptId)) ??
    (await readLocalAttempts()).attempts.find((item) => item.id === params.attemptId) ??
    null;
  if (!current) throw new Error("Attempt not found.");
  if (current.studentId !== params.studentId) throw new Error("Unauthorized attempt access.");
  if (current.status !== "in_progress") return current;

  const updated: MockTestAttempt = {
    ...current,
    answers: sanitizeAttemptAnswers(params.answers || []),
    updatedAt: nowIso(),
  };

  const supaUpdated = await supabaseUpdateAttempt(updated);
  if (supaUpdated) {
    await syncLocalAttempt(supaUpdated);
    return supaUpdated;
  }

  await syncLocalAttempt(updated);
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
  const current =
    (await supabaseGetAttemptById(params.attemptId)) ??
    (await readLocalAttempts()).attempts.find((item) => item.id === params.attemptId) ??
    null;
  if (!current) throw new Error("Attempt not found.");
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

  const supaUpdated = await supabaseUpdateAttempt(updated);
  if (supaUpdated) {
    await syncLocalAttempt(supaUpdated);
    return supaUpdated;
  }

  await syncLocalAttempt(updated);
  return updated;
}

/**
 * Keep the local file in sync with the latest attempt copy. Best-effort —
 * silently skips if the filesystem is read-only.
 */
async function syncLocalAttempt(attempt: MockTestAttempt) {
  const store = await readLocalAttempts();
  const idx = store.attempts.findIndex((item) => item.id === attempt.id);
  if (idx >= 0) store.attempts[idx] = attempt;
  else store.attempts.unshift(attempt);
  await writeLocalAttempts(store);
}
