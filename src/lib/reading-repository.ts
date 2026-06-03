import { gradeReadingQuestion } from "@/lib/reading-scoring";
import { parseMockTestCategory, type MockTestCategory } from "@/lib/mock-test-categories";
import { unstable_cache } from "next/cache";
import { getSupabaseServerClient } from "@/lib/supabase-server";
import type {
  ReadingPassagePublic,
  ReadingQuestionAdmin,
  ReadingQuestionPublic,
  ReadingQuestionType,
  ReadingReviewItem,
  ReadingSessionPayload,
  ReadingStudentMockInProgress,
  ReadingStudentMockSubmission,
  ReadingTestSummary,
} from "@/lib/reading-db-types";
import { READING_QUESTION_TYPES } from "@/lib/reading-db-types";

type PassageRow = {
  id: string;
  test_id: string;
  title: string;
  passage_text: string;
  passage_image: string | null;
  order_no: number;
};

type QuestionRow = {
  id: string;
  passage_id: string;
  question_no: number;
  question_type: string;
  question_text: string;
  options: unknown;
  correct_answer: string;
  explanation: string;
  order_no: number;
  question_group_id?: string | null;
};

const READING_QUESTION_SELECT_BASE =
  "id,passage_id,question_no,question_type,question_text,options,correct_answer,explanation,order_no";
const READING_QUESTION_SELECT_WITH_GROUP = `${READING_QUESTION_SELECT_BASE},question_group_id`;

function isMissingTimeTakenSecondsColumnError(message: string): boolean {
  const m = message.toLowerCase();
  if (!m.includes("time_taken_seconds")) return false;
  return (
    m.includes("does not exist") ||
    m.includes("schema cache") ||
    m.includes("could not find") ||
    m.includes("unknown column")
  );
}

function isMissingQuestionGroupIdColumnError(message: string): boolean {
  const m = message.toLowerCase();
  if (!m.includes("question_group_id")) return false;
  return (
    m.includes("does not exist") ||
    m.includes("schema cache") ||
    m.includes("could not find") ||
    m.includes("unknown column")
  );
}

function isReadingQuestionType(value: string): value is ReadingQuestionType {
  return (READING_QUESTION_TYPES as string[]).includes(value);
}

function toPublicQuestion(row: QuestionRow): ReadingQuestionPublic | null {
  if (!isReadingQuestionType(row.question_type)) {
    return null;
  }
  return {
    id: row.id,
    passage_id: row.passage_id,
    question_no: row.question_no,
    question_type: row.question_type,
    question_text: row.question_text,
    options: row.options,
    order_no: row.order_no,
  };
}

function toAdminQuestion(row: QuestionRow): ReadingQuestionAdmin | null {
  const publicQuestion = toPublicQuestion(row);
  if (!publicQuestion) return null;
  return {
    ...publicQuestion,
    correct_answer: row.correct_answer,
    explanation: row.explanation,
    question_group_id: row.question_group_id ?? null,
  };
}

function toTestSummary(row: {
  id: string;
  title: string;
  slug: string | null;
  is_published: boolean;
  mock_category?: string | null;
  explanation_pdf_url?: string | null;
}): ReadingTestSummary {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    is_published: row.is_published,
    mock_category: parseMockTestCategory(row.mock_category),
    explanation_pdf_url: (row.explanation_pdf_url ?? "").trim(),
  };
}

const READING_TEST_SUMMARY_SELECT = "id,title,slug,is_published,mock_category,explanation_pdf_url";

export const PUBLISHED_READING_TESTS_CACHE_TAG = "published-reading-tests";

async function listPublishedReadingTestsUncached(
  category?: MockTestCategory | null
): Promise<ReadingTestSummary[]> {
  const supabase = getSupabaseServerClient();
  let query = supabase
    .from("reading_tests")
    .select(READING_TEST_SUMMARY_SELECT)
    .eq("is_published", true)
    .order("created_at", { ascending: false });
  if (category) query = query.eq("mock_category", category);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data || []).map((r) => toTestSummary(r));
}

const getPublishedReadingTestsCached = unstable_cache(
  async (categoryKey: string) => {
    const category =
      categoryKey === "all" ? null : (categoryKey as MockTestCategory);
    return listPublishedReadingTestsUncached(category);
  },
  ["published-reading-tests"],
  { revalidate: 60, tags: [PUBLISHED_READING_TESTS_CACHE_TAG] }
);

export async function listPublishedReadingTests(
  category?: MockTestCategory | null
): Promise<ReadingTestSummary[]> {
  return getPublishedReadingTestsCached(category ?? "all");
}

export async function listAllReadingTestsAdmin(category?: MockTestCategory | null): Promise<ReadingTestSummary[]> {
  const supabase = getSupabaseServerClient();
  let query = supabase.from("reading_tests").select(READING_TEST_SUMMARY_SELECT).order("created_at", { ascending: false });
  if (category) query = query.eq("mock_category", category);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data || []).map((r) => toTestSummary(r));
}

export async function getReadingTestMetaByIdOrSlug(idOrSlug: string) {
  const supabase = getSupabaseServerClient();
  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(idOrSlug);

  const result = isUuid
    ? await supabase.from("reading_tests").select(READING_TEST_SUMMARY_SELECT).eq("id", idOrSlug).maybeSingle()
    : await supabase.from("reading_tests").select(READING_TEST_SUMMARY_SELECT).eq("slug", idOrSlug).maybeSingle();
  if (result.error) throw new Error(result.error.message);
  if (!result.data) return null;
  return toTestSummary(result.data);
}

async function loadPassagesAndQuestions(testId: string): Promise<{
  passages: PassageRow[];
  questions: QuestionRow[];
}> {
  const supabase = getSupabaseServerClient();
  const { data: passages, error: pErr } = await supabase
    .from("reading_passages")
    .select("id,test_id,title,passage_text,passage_image,order_no")
    .eq("test_id", testId)
    .order("order_no", { ascending: true });

  if (pErr) throw new Error(pErr.message);
  const plist = (passages || []) as PassageRow[];
  if (plist.length === 0) return { passages: [], questions: [] };

  const passageIds = plist.map((p) => p.id);
  const q1 = await supabase
    .from("reading_questions")
    .select(READING_QUESTION_SELECT_WITH_GROUP)
    .in("passage_id", passageIds)
    .order("order_no", { ascending: true });

  const qFinal =
    q1.error && isMissingQuestionGroupIdColumnError(q1.error.message)
      ? await supabase
          .from("reading_questions")
          .select(READING_QUESTION_SELECT_BASE)
          .in("passage_id", passageIds)
          .order("order_no", { ascending: true })
      : q1;

  if (qFinal.error) throw new Error(qFinal.error.message);
  return { passages: plist, questions: (qFinal.data || []) as QuestionRow[] };
}

export async function getPublishedReadingSession(idOrSlug: string): Promise<ReadingSessionPayload | null> {
  const meta = await getReadingTestMetaByIdOrSlug(idOrSlug);
  if (!meta || !meta.is_published) return null;

  const { passages, questions } = await loadPassagesAndQuestions(meta.id);
  return {
    test: {
      id: meta.id,
      title: meta.title,
      slug: meta.slug,
      explanation_pdf_url: meta.explanation_pdf_url,
    },
    passages: passages.map((p) => ({
      id: p.id,
      test_id: p.test_id,
      title: p.title,
      passage_text: p.passage_text,
      passage_image: p.passage_image,
      order_no: p.order_no,
    })),
    questions: questions
      .map(toPublicQuestion)
      .filter((q): q is ReadingQuestionPublic => Boolean(q)),
  };
}

export async function getReadingTestFullAdmin(testId: string): Promise<{
  test: ReadingTestSummary;
  passages: ReadingPassagePublic[];
  questions: ReadingQuestionAdmin[];
} | null> {
  const supabase = getSupabaseServerClient();
  const { data: testRow, error: tErr } = await supabase
    .from("reading_tests")
    .select(READING_TEST_SUMMARY_SELECT)
    .eq("id", testId)
    .maybeSingle();

  if (tErr) throw new Error(tErr.message);
  if (!testRow) return null;

  const { passages, questions } = await loadPassagesAndQuestions(testId);
  return {
    test: toTestSummary(testRow),
    passages: passages.map((p) => ({
      id: p.id,
      test_id: p.test_id,
      title: p.title,
      passage_text: p.passage_text,
      passage_image: p.passage_image,
      order_no: p.order_no,
    })),
    questions: questions
      .map(toAdminQuestion)
      .filter((q): q is ReadingQuestionAdmin => Boolean(q)),
  };
}

export async function getQuestionIdsForTest(testId: string): Promise<string[]> {
  const { questions } = await loadPassagesAndQuestions(testId);
  return questions.map((q) => q.id);
}

export async function getSavedAnswersMap(params: {
  testId: string;
  userId: number | null;
  guestSessionId: string | null;
}): Promise<Record<string, string>> {
  const questionIds = await getQuestionIdsForTest(params.testId);
  if (questionIds.length === 0) return {};

  const supabase = getSupabaseServerClient();
  let query = supabase.from("reading_user_answers").select("question_id,answer").in("question_id", questionIds);

  if (params.userId != null) {
    query = query.eq("user_id", params.userId).is("guest_session_id", null);
  } else if (params.guestSessionId) {
    query = query.is("user_id", null).eq("guest_session_id", params.guestSessionId);
  } else {
    return {};
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const map: Record<string, string> = {};
  for (const row of data || []) {
    map[(row as { question_id: string }).question_id] = (row as { answer: string }).answer ?? "";
  }
  return map;
}

/** Remove all saved answers for this test (student or guest). Published tests only. */
export async function clearSavedAnswersForPublishedTest(params: {
  testId: string;
  userId: number | null;
  guestSessionId: string | null;
}) {
  const meta = await getReadingTestMetaByIdOrSlug(params.testId);
  if (!meta || !meta.is_published) {
    throw new Error("The test could not be found.");
  }

  if (params.userId == null && !params.guestSessionId) {
    throw new Error("Either userId or guestSessionId is required.");
  }

  const questionIds = await getQuestionIdsForTest(meta.id);
  if (questionIds.length === 0) return;

  const supabase = getSupabaseServerClient();
  let del = supabase.from("reading_user_answers").delete().in("question_id", questionIds);

  if (params.userId != null) {
    del = del.eq("user_id", params.userId).is("guest_session_id", null);
  } else {
    del = del.is("user_id", null).eq("guest_session_id", params.guestSessionId!);
  }

  const { error } = await del;
  if (error) throw new Error(error.message);
}

export async function recordStudentMockSubmission(params: {
  userId: number;
  testId: string;
  correctCount: number;
  total: number;
  timeTakenSeconds?: number | null;
}) {
  const meta = await getReadingTestMetaByIdOrSlug(params.testId);
  if (!meta || !meta.is_published) {
    throw new Error("The test could not be found.");
  }
  if (params.total <= 0) return;
  if (
    !Number.isInteger(params.correctCount) ||
    !Number.isInteger(params.total) ||
    params.correctCount < 0 ||
    params.correctCount > params.total
  ) {
    throw new Error("Invalid score.");
  }

  const timeTaken =
    params.timeTakenSeconds != null && Number.isFinite(params.timeTakenSeconds)
      ? Math.max(0, Math.min(10800, Math.floor(params.timeTakenSeconds)))
      : null;

  const supabase = getSupabaseServerClient();
  const rowWithTime = {
    user_id: params.userId,
    test_id: meta.id,
    correct_count: params.correctCount,
    total: params.total,
    time_taken_seconds: timeTaken,
  };
  let ins = await supabase.from("reading_student_mock_submissions").insert(rowWithTime);
  if (ins.error && isMissingTimeTakenSecondsColumnError(ins.error.message)) {
    ins = await supabase.from("reading_student_mock_submissions").insert({
      user_id: params.userId,
      test_id: meta.id,
      correct_count: params.correctCount,
      total: params.total,
    });
  }
  if (ins.error) throw new Error(ins.error.message);
}

export async function listStudentMockSubmissions(
  userId: number,
  limit = 40
): Promise<ReadingStudentMockSubmission[]> {
  const supabase = getSupabaseServerClient();
  type SubmissionRow = {
    id: string;
    created_at: string;
    test_id: string;
    correct_count: number;
    total: number;
    time_taken_seconds?: number | null;
  };

  const primary = await supabase
    .from("reading_student_mock_submissions")
    .select("id, created_at, test_id, correct_count, total, time_taken_seconds")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  let rows: SubmissionRow[] | null = (primary.data as SubmissionRow[] | null) ?? null;
  let error = primary.error;

  if (error && isMissingTimeTakenSecondsColumnError(error.message)) {
    const fallback = await supabase
      .from("reading_student_mock_submissions")
      .select("id, created_at, test_id, correct_count, total")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);
    rows = (fallback.data || []).map((r) => ({ ...r, time_taken_seconds: null }));
    error = fallback.error;
  }

  if (error) {
    const m = error.message.toLowerCase();
    if (
      m.includes("reading_student_mock_submissions") &&
      (m.includes("does not exist") || m.includes("schema cache") || m.includes("could not find"))
    ) {
      return [];
    }
    throw new Error(error.message);
  }
  if (!rows?.length) return [];

  const testIds = [...new Set(rows.map((r) => r.test_id))];
  const { data: tests, error: tErr } = await supabase.from("reading_tests").select("id, title").in("id", testIds);
  if (tErr) throw new Error(tErr.message);
  const titleBy = new Map((tests as { id: string; title: string }[]).map((t) => [t.id, t.title]));

  return rows.map((r) => ({
    id: r.id,
    created_at: r.created_at,
    test_id: r.test_id,
    test_title: titleBy.get(r.test_id) || "Reading mock",
    correct_count: r.correct_count,
    total: r.total,
    time_taken_seconds:
      r.time_taken_seconds != null && Number.isFinite(r.time_taken_seconds)
        ? Math.max(0, Math.floor(r.time_taken_seconds))
        : null,
  }));
}

/** Tests the student has started (non-empty answers) but not “done”: missing answers or never submitted. */
export async function listStudentInProgressMockTests(userId: number): Promise<ReadingStudentMockInProgress[]> {
  const supabase = getSupabaseServerClient();

  const { data: subRows, error: sErr } = await supabase
    .from("reading_student_mock_submissions")
    .select("test_id")
    .eq("user_id", userId);

  let submittedTests = new Set<string>();
  if (sErr) {
    const m = sErr.message.toLowerCase();
    if (
      !m.includes("reading_student_mock_submissions") ||
      (!m.includes("does not exist") && !m.includes("schema cache") && !m.includes("could not find"))
    ) {
      throw new Error(sErr.message);
    }
  } else {
    submittedTests = new Set((subRows as { test_id: string }[] | null)?.map((r) => r.test_id) ?? []);
  }

  const { data: ansRows, error: aErr } = await supabase
    .from("reading_user_answers")
    .select("question_id, answer")
    .eq("user_id", userId)
    .is("guest_session_id", null);
  if (aErr) throw new Error(aErr.message);
  if (!ansRows?.length) return [];

  const answerMap = new Map<string, string>();
  for (const r of ansRows as { question_id: string; answer: string }[]) {
    answerMap.set(r.question_id, r.answer ?? "");
  }

  const answeredQuestionIds = [...answerMap.keys()];
  const { data: qRows, error: qErr } = await supabase
    .from("reading_questions")
    .select("id, passage_id")
    .in("id", answeredQuestionIds);
  if (qErr) throw new Error(qErr.message);
  if (!qRows?.length) return [];

  const passageIds = [...new Set((qRows as { passage_id: string }[]).map((q) => q.passage_id))];
  const { data: pRows, error: pErr } = await supabase
    .from("reading_passages")
    .select("id, test_id")
    .in("id", passageIds);
  if (pErr) throw new Error(pErr.message);

  const testByPassage = new Map((pRows as { id: string; test_id: string }[]).map((p) => [p.id, p.test_id]));
  const qToTest = new Map<string, string>();
  for (const q of qRows as { id: string; passage_id: string }[]) {
    const tid = testByPassage.get(q.passage_id);
    if (tid) qToTest.set(q.id, tid);
  }

  const candidateTestIds = [...new Set(qToTest.values())];
  const { data: tRows, error: tErr } = await supabase
    .from("reading_tests")
    .select("id, title, is_published")
    .in("id", candidateTestIds);
  if (tErr) throw new Error(tErr.message);

  const published = new Set(
    (tRows as { id: string; is_published: boolean }[]).filter((t) => t.is_published).map((t) => t.id)
  );
  const titleByTest = new Map((tRows as { id: string; title: string }[]).map((t) => [t.id, t.title]));

  const byTestQuestions = new Map<string, Set<string>>();
  for (const [qid, tid] of qToTest) {
    if (!published.has(tid)) continue;
    if (!byTestQuestions.has(tid)) byTestQuestions.set(tid, new Set());
    byTestQuestions.get(tid)!.add(qid);
  }

  const out: ReadingStudentMockInProgress[] = [];
  for (const [testId, qSet] of byTestQuestions) {
    let answeredNonEmpty = 0;
    for (const qid of qSet) {
      const a = answerMap.get(qid) ?? "";
      if (String(a).trim() !== "") answeredNonEmpty++;
    }
    if (answeredNonEmpty === 0) continue;

    const total = (await getQuestionIdsForTest(testId)).length;
    if (total === 0) continue;

    const fullyAnswered = answeredNonEmpty >= total;
    const hasSubmission = submittedTests.has(testId);
    if (fullyAnswered && hasSubmission) continue;

    out.push({
      test_id: testId,
      test_title: titleByTest.get(testId) || "Reading mock",
      answered_count: answeredNonEmpty,
      total_questions: total,
    });
  }

  out.sort((a, b) => a.test_title.localeCompare(b.test_title));
  return out;
}

export async function isQuestionInPublishedTest(questionId: string): Promise<boolean> {
  const supabase = getSupabaseServerClient();
  const { data: qRow, error: qErr } = await supabase
    .from("reading_questions")
    .select("passage_id")
    .eq("id", questionId)
    .maybeSingle();
  if (qErr || !qRow) return false;

  const { data: pRow, error: pErr } = await supabase
    .from("reading_passages")
    .select("test_id")
    .eq("id", (qRow as { passage_id: string }).passage_id)
    .maybeSingle();
  if (pErr || !pRow) return false;

  const { data: tRow, error: tErr } = await supabase
    .from("reading_tests")
    .select("is_published")
    .eq("id", (pRow as { test_id: string }).test_id)
    .maybeSingle();
  if (tErr || !tRow) return false;
  return Boolean((tRow as { is_published: boolean }).is_published);
}

export async function upsertReadingUserAnswer(params: {
  questionId: string;
  answer: string;
  userId: number | null;
  guestSessionId: string | null;
}) {
  if (params.userId == null && !params.guestSessionId) {
    throw new Error("Either userId or guestSessionId is required.");
  }

  const supabase = getSupabaseServerClient();

  let existing = null as { id: string } | null;
  if (params.userId != null) {
    const { data } = await supabase
      .from("reading_user_answers")
      .select("id")
      .eq("question_id", params.questionId)
      .eq("user_id", params.userId)
      .is("guest_session_id", null)
      .maybeSingle();
    existing = data as { id: string } | null;
  } else {
    const { data } = await supabase
      .from("reading_user_answers")
      .select("id")
      .eq("question_id", params.questionId)
      .is("user_id", null)
      .eq("guest_session_id", params.guestSessionId!)
      .maybeSingle();
    existing = data as { id: string } | null;
  }

  if (existing?.id) {
    const { error } = await supabase
      .from("reading_user_answers")
      .update({ answer: params.answer })
      .eq("id", existing.id);
    if (error) throw new Error(error.message);
    return;
  }

  const insertRow =
    params.userId != null
      ? {
          question_id: params.questionId,
          answer: params.answer,
          user_id: params.userId,
          guest_session_id: null,
        }
      : {
          question_id: params.questionId,
          answer: params.answer,
          user_id: null,
          guest_session_id: params.guestSessionId!,
        };

  const { error: insErr } = await supabase.from("reading_user_answers").insert(insertRow);
  if (insErr) throw new Error(insErr.message);
}

export async function buildReadingReview(params: {
  testId: string;
  answers: Record<string, string>;
}): Promise<ReadingReviewItem[]> {
  const { questions } = await loadPassagesAndQuestions(params.testId);
  if (questions.length === 0) return [];

  return questions
    .map((row) => toAdminQuestion(row))
    .filter((q): q is ReadingQuestionAdmin => Boolean(q))
    .map((q) => {
    const userAnswer = params.answers[q.id] ?? "";
    return {
      question_id: q.id,
      passage_id: q.passage_id,
      question_no: q.question_no,
      question_type: q.question_type,
      question_text: q.question_text,
      user_answer: userAnswer,
      correct_answer: q.correct_answer,
      explanation: q.explanation,
      is_correct: gradeReadingQuestion(q.question_type, userAnswer, q.correct_answer),
    };
    });
}

/* ------------------------------ Admin writes ------------------------------ */

export async function adminCreateReadingTest(input: {
  title: string;
  slug?: string | null;
  is_published?: boolean;
  mock_category?: MockTestCategory;
}) {
  const supabase = getSupabaseServerClient();
  const insertRow = {
    title: input.title.trim(),
    slug: input.slug?.trim() || null,
    is_published: input.is_published ?? false,
    mock_category: input.mock_category ?? "reading",
  };
  const { data, error } = await supabase.from("reading_tests").insert(insertRow).select(READING_TEST_SUMMARY_SELECT).single();
  if (error) throw new Error(error.message);
  return toTestSummary(data);
}

export async function adminUpdateReadingTest(
  testId: string,
  patch: Partial<{
    title: string;
    slug: string | null;
    is_published: boolean;
    mock_category: MockTestCategory;
    explanation_pdf_url: string;
  }>
) {
  const supabase = getSupabaseServerClient();
  const row: Record<string, unknown> = {};
  if (patch.title !== undefined) row.title = patch.title.trim();
  if (patch.slug !== undefined) row.slug = patch.slug?.trim() || null;
  if (patch.is_published !== undefined) row.is_published = patch.is_published;
  if (patch.mock_category !== undefined) row.mock_category = patch.mock_category;
  if (patch.explanation_pdf_url !== undefined) row.explanation_pdf_url = patch.explanation_pdf_url.trim();

  const { error } = await supabase.from("reading_tests").update(row).eq("id", testId);
  if (error) throw new Error(error.message);
}

export async function adminDeleteReadingTest(testId: string) {
  const supabase = getSupabaseServerClient();
  const { error } = await supabase.from("reading_tests").delete().eq("id", testId);
  if (error) throw new Error(error.message);
}

export async function adminCreatePassage(input: {
  test_id: string;
  title: string;
  passage_text: string;
  passage_image?: string | null;
  order_no?: number;
}) {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("reading_passages")
    .insert({
      test_id: input.test_id,
      title: input.title,
      passage_text: input.passage_text,
      passage_image: input.passage_image ?? null,
      order_no: input.order_no ?? 0,
    })
    .select("id,test_id,title,passage_text,passage_image,order_no")
    .single();

  if (error) throw new Error(error.message);
  return data as ReadingPassagePublic;
}

export async function adminUpdatePassage(
  passageId: string,
  patch: Partial<Pick<ReadingPassagePublic, "title" | "passage_text" | "passage_image" | "order_no">>
) {
  const supabase = getSupabaseServerClient();
  const { error } = await supabase.from("reading_passages").update(patch).eq("id", passageId);
  if (error) throw new Error(error.message);
}

export async function adminDeletePassage(passageId: string) {
  const supabase = getSupabaseServerClient();
  const { error } = await supabase.from("reading_passages").delete().eq("id", passageId);
  if (error) throw new Error(error.message);
}

export async function adminCreateQuestion(input: {
  passage_id: string;
  question_no: number;
  question_type: ReadingQuestionType;
  question_text: string;
  options?: unknown;
  correct_answer: string;
  explanation?: string;
  order_no?: number;
  question_group_id?: string | null;
}) {
  const supabase = getSupabaseServerClient();
  const insertRow: Record<string, unknown> = {
    passage_id: input.passage_id,
    question_no: input.question_no,
    question_type: input.question_type,
    question_text: input.question_text,
    options: input.options ?? null,
    correct_answer: input.correct_answer,
    explanation: input.explanation ?? "",
    order_no: input.order_no ?? 0,
  };
  const gid = input.question_group_id?.trim();
  if (gid) insertRow.question_group_id = gid;

  let ins = await supabase
    .from("reading_questions")
    .insert(insertRow)
    .select(READING_QUESTION_SELECT_WITH_GROUP)
    .single();

  if (ins.error && isMissingQuestionGroupIdColumnError(ins.error.message) && "question_group_id" in insertRow) {
    delete insertRow.question_group_id;
    ins = await supabase
      .from("reading_questions")
      .insert(insertRow)
      .select(READING_QUESTION_SELECT_BASE)
      .single();
  }

  if (ins.error) throw new Error(ins.error.message);
  const data = ins.data;
  const created = toAdminQuestion(data as QuestionRow);
  if (!created) {
    throw new Error("The question was saved but could not be loaded. Check question_type in the database.");
  }
  return created;
}

export async function adminUpdateQuestion(
  questionId: string,
  patch: Partial<{
    question_no: number;
    question_type: ReadingQuestionType;
    question_text: string;
    options: unknown;
    correct_answer: string;
    explanation: string;
    order_no: number;
    question_group_id: string | null;
  }>
) {
  const supabase = getSupabaseServerClient();
  let { error } = await supabase.from("reading_questions").update(patch).eq("id", questionId);
  if (
    error &&
    patch.question_group_id !== undefined &&
    isMissingQuestionGroupIdColumnError(error.message)
  ) {
    const { question_group_id: _q, ...rest } = patch;
    if (Object.keys(rest).length === 0) return;
    const second = await supabase.from("reading_questions").update(rest).eq("id", questionId);
    error = second.error;
  }
  if (error) throw new Error(error.message);
}

export async function adminDeleteQuestion(questionId: string) {
  const supabase = getSupabaseServerClient();
  const { error } = await supabase.from("reading_questions").delete().eq("id", questionId);
  if (error) throw new Error(error.message);
}
