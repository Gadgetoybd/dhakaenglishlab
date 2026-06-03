"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReadingQuestionAdmin, ReadingPassagePublic, ReadingTestSummary } from "@/lib/reading-db-types";
import { READING_QUESTION_TYPES, type ReadingQuestionType } from "@/lib/reading-db-types";
import {
  formatGapCorrectForAdmin,
  getGapPrompts,
  getMcqChoices,
  parseGapCorrectAnswers,
  parseGapCorrectInput,
  stringifyGapCorrectAnswers,
} from "@/lib/reading-question-ui";
import {
  MOCK_TEST_CATEGORIES_LIVE,
  MOCK_TEST_CATEGORY_KEYS,
  MOCK_TEST_CATEGORY_LABELS,
  type MockTestCategory,
} from "@/lib/mock-test-categories";
import { uniqueSlugFromTitle } from "@/lib/slugify";
import { questionTextPlainPreview } from "@/lib/question-text-html";
import { RichTextQuestionEditor } from "@/components/rich-text-question-editor";

const ADMIN_FIELD_INPUT =
  "h-10 w-full rounded-xl border border-[#d8e2f5] px-3 py-2 text-sm leading-normal";

type FullTest = {
  test: ReadingTestSummary;
  passages: ReadingPassagePublic[];
  questions: ReadingQuestionAdmin[];
};

type NewQuestionDraft = {
  question_type: ReadingQuestionType;
  question_text: string;
  item_count?: number;
  /** Filling the gaps: one row per blank (set in create popup). */
  gap_prompts?: string[];
  gap_answers?: string[];
};

/** Batch create: stable Q# / order, one refresh at end, optional shared group id. */
type AddQuestionOptions = {
  questionNo?: number;
  orderNo?: number;
  skipRefresh?: boolean;
  questionGroupId?: string | null;
};

type AdminQuestionCluster =
  | { kind: "single"; question: ReadingQuestionAdmin }
  | { kind: "group"; groupId: string; items: ReadingQuestionAdmin[] };

function buildAdminQuestionClusters(questions: ReadingQuestionAdmin[]): AdminQuestionCluster[] {
  const sorted = [...questions].sort((a, b) => {
    if (a.order_no !== b.order_no) return a.order_no - b.order_no;
    return a.question_no - b.question_no;
  });
  const processed = new Set<string>();
  const out: AdminQuestionCluster[] = [];
  for (const q of sorted) {
    if (processed.has(q.id)) continue;
    const gid = (q.question_group_id ?? "").trim();
    if (gid && q.question_type === "filling_the_gaps") {
      const members = sorted.filter(
        (x) => (x.question_group_id ?? "").trim() === gid && x.question_type === "filling_the_gaps"
      );
      for (const m of members) processed.add(m.id);
      out.push({ kind: "group", groupId: gid, items: members });
    } else {
      processed.add(q.id);
      out.push({ kind: "single", question: q });
    }
  }
  return out;
}

/** One “Filling the gaps” question in the multi-question create popup (client-only ids). */
type GapCreateBlock = {
  localId: string;
  questionText: string;
  gapRows: Array<{ prompt: string; answer: string }>;
};

function defaultGapModalRows(): Array<{ prompt: string; answer: string }> {
  return [
    { prompt: "Blank 1", answer: "" },
    { prompt: "Blank 2", answer: "" },
  ];
}

const QUESTION_TYPE_LABELS: Record<ReadingQuestionType, string> = {
  mcq: "Multiple Choice (MCQ)",
  true_false_not_given: "True / False / Not Given",
  filling_the_gaps: "Filling the Gaps",
  note_completion: "Note Completion",
  short_answer: "Short Answer",
  matching: "Matching",
};

function parseOptionsInput(raw: string): unknown {
  const t = raw.trim();
  if (!t) return null;
  return JSON.parse(t) as unknown;
}

function toMcqOptionsJson(options: string[]): string {
  const cleaned = options.map((x) => x.trim()).filter(Boolean);
  return JSON.stringify(cleaned, null, 2);
}

function parseMatchingOptions(options: unknown): { left: string[]; right: string[] } {
  if (!options || typeof options !== "object" || Array.isArray(options)) {
    return { left: [], right: [] };
  }
  const maybe = options as { left?: unknown; right?: unknown };
  const left = Array.isArray(maybe.left) ? maybe.left.map((x) => String(x)) : [];
  const right = Array.isArray(maybe.right) ? maybe.right.map((x) => String(x)) : [];
  return { left, right };
}

function toMatchingOptionsJson(left: string[], right: string[]): string {
  const l = left.map((x) => x.trim()).filter(Boolean);
  const r = right.map((x) => x.trim()).filter(Boolean);
  return JSON.stringify({ left: l, right: r }, null, 2);
}

function toGapOptionsJson(prompts: string[]): string {
  const blanks = prompts.map((x) => x.trim()).filter(Boolean);
  return JSON.stringify({ blanks }, null, 2);
}

type Props = {
  activeCategory: MockTestCategory;
  /** Full-page edit: only this test’s editor (no list / create form above). */
  focusedTestId?: string;
};

function AdminReadingDbManagerInner({ activeCategory, focusedTestId }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlTestId = searchParams.get("test") ?? searchParams.get("testId");
  const lastAppliedUrlTestIdRef = useRef<string | null>(null);

  const [tests, setTests] = useState<ReadingTestSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [openMenuTestId, setOpenMenuTestId] = useState<string | null>(null);
  const [full, setFull] = useState<FullTest | null>(null);
  const [status, setStatus] = useState("");
  const [savingMeta, setSavingMeta] = useState(false);

  const [newTestTitle, setNewTestTitle] = useState("");
  const [newTestSlug, setNewTestSlug] = useState("");
  const [newTestPublished, setNewTestPublished] = useState(true);
  const newSlugManual = useRef(false);

  const existingSlugs = useMemo(
    () => tests.map((t) => t.slug).filter((s): s is string => Boolean(s?.trim())),
    [tests]
  );

  const refreshTests = useCallback(async () => {
    const qs = new URLSearchParams({ category: activeCategory });
    const res = await fetch(`/api/admin/reading/tests?${qs}`);
    const data = (await res.json()) as { ok?: boolean; tests?: ReadingTestSummary[] };
    if (data.ok && data.tests) setTests(data.tests);
  }, [activeCategory]);

  const refreshFull = useCallback(async (testId: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/admin/reading/tests/${testId}`);
      const data = (await res.json()) as {
        ok?: boolean;
        test?: ReadingTestSummary;
        passages?: ReadingPassagePublic[];
        questions?: ReadingQuestionAdmin[];
        error?: string;
      };
      if (data.ok && data.test) {
        if (focusedTestId && data.test.mock_category !== activeCategory) {
          setStatus(
            `This test is filed under “${MOCK_TEST_CATEGORY_LABELS[data.test.mock_category]}”. Open it from that skill in the mock-test admin.`
          );
          return false;
        }
        setFull({
          test: data.test,
          passages: Array.isArray(data.passages) ? data.passages : [],
          questions: Array.isArray(data.questions) ? data.questions : [],
        });
        return true;
      }
      setStatus(data.error || "Could not load the test.");
      return false;
    } catch {
      setStatus("Could not load the test.");
      return false;
    }
  }, [activeCategory, focusedTestId]);

  useEffect(() => {
    if (focusedTestId) return;
    const timer = window.setTimeout(() => {
      setSelectedId(null);
      setFull(null);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [activeCategory, focusedTestId]);

  useEffect(() => {
    if (focusedTestId) return;
    const timer = window.setTimeout(() => {
      void refreshTests();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refreshTests, focusedTestId]);

  useEffect(() => {
    lastAppliedUrlTestIdRef.current = null;
  }, [urlTestId, activeCategory, focusedTestId]);

  useEffect(() => {
    if (focusedTestId) return;
    if (!urlTestId || tests.length === 0) return;
    if (lastAppliedUrlTestIdRef.current === urlTestId) return;

    const match = tests.find((t) => t.id === urlTestId);
    if (!match) {
      lastAppliedUrlTestIdRef.current = urlTestId;
      setStatus("That test is not in this category. Use the list or open it from the correct mock-test page.");
      return;
    }
    lastAppliedUrlTestIdRef.current = urlTestId;
    setSelectedId(urlTestId);
    void refreshFull(urlTestId);
  }, [focusedTestId, urlTestId, tests, refreshFull]);

  useEffect(() => {
    if (!focusedTestId) return;
    setSelectedId(focusedTestId);
    void refreshTests();
  }, [focusedTestId, refreshTests]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (selectedId) void refreshFull(selectedId);
      else setFull(null);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [selectedId, refreshFull]);

  useEffect(() => {
    if (selectedId && !tests.some((t) => t.id === selectedId)) {
      const timer = window.setTimeout(() => {
        setSelectedId(null);
        setFull(null);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [tests, selectedId]);

  const questionsByPassage = useMemo(() => {
    const m = new Map<string, ReadingQuestionAdmin[]>();
    if (!full) return m;
    for (const q of full.questions) {
      const list = m.get(q.passage_id) || [];
      list.push(q);
      m.set(q.passage_id, list);
    }
    for (const list of m.values()) {
      list.sort((a, b) => a.order_no - b.order_no || a.question_no - b.question_no);
    }
    return m;
  }, [full]);

  const sortedPassages = useMemo(() => {
    if (!full) return [];
    return [...full.passages].sort((a, b) => a.order_no - b.order_no);
  }, [full]);

  const onCreateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("");
    const title = newTestTitle.trim();
    if (!title) {
      setStatus("Please provide a test title.");
      return;
    }
    const res = await fetch("/api/admin/reading/tests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        slug:
          newTestSlug.trim() ||
          uniqueSlugFromTitle(title, existingSlugs) ||
          null,
        is_published: newTestPublished,
        mock_category: activeCategory,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; test?: ReadingTestSummary; error?: string };
    if (!res.ok || !data.ok || !data.test) {
      setStatus(data.error || "Could not create the test.");
      return;
    }
    setNewTestTitle("");
    setNewTestSlug("");
    newSlugManual.current = false;
    setNewTestPublished(true);
    await refreshTests();
    setSelectedId(data.test.id);
    setOpenMenuTestId(null);
    setStatus("Test created successfully.");
  };

  const onUpdateTestMeta = async (
    patch: Partial<{
      title: string;
      slug: string | null;
      is_published: boolean;
      mock_category: MockTestCategory;
      explanation_pdf_url: string;
    }>
  ) => {
    if (!full || savingMeta) return;
    if (patch.title !== undefined && !patch.title.trim()) {
      setStatus("Please provide a test title.");
      return;
    }
    setSavingMeta(true);
    setStatus("");
    try {
      const res = await fetch(`/api/admin/reading/tests/${full.test.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setStatus(data.error || "Could not update the test.");
        return;
      }
      await refreshTests();
      if (patch.mock_category !== undefined && patch.mock_category !== activeCategory) {
        const id = full.test.id;
        const nextCat = patch.mock_category;
        setSelectedId(null);
        setFull(null);
        setStatus(`Saved. This test is now under “${MOCK_TEST_CATEGORY_LABELS[nextCat]}” in the menu.`);
        if (focusedTestId) {
          router.push(`/admin/mock-tests/${nextCat}/edit/${id}`);
        }
        return;
      }
      const ok = await refreshFull(full.test.id);
      if (!ok) {
        setStatus("Saved, but could not reload the test. Refresh the page.");
        return;
      }
      setStatus("Test settings saved successfully.");
    } catch {
      setStatus("Could not update the test. Check your connection and try again.");
    } finally {
      setSavingMeta(false);
    }
  };

  const onDeleteTestById = async (testId: string) => {
    if (!window.confirm("Delete this test and all passages/questions?")) return;
    setOpenMenuTestId(null);
    const res = await fetch(`/api/admin/reading/tests/${testId}`, { method: "DELETE" });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setStatus(data.error || "Could not delete the test.");
      return;
    }
    if (selectedId === testId) {
      setSelectedId(null);
      setFull(null);
    }
    await refreshTests();
    setStatus("Test deleted successfully.");
    if (focusedTestId === testId) {
      router.push(`/admin/mock-tests/${activeCategory}`);
    }
  };

  const onDeleteTest = async () => {
    if (!full) return;
    await onDeleteTestById(full.test.id);
  };

  const onTogglePublishedForTest = async (testId: string, nextPublished: boolean) => {
    setStatus("");
    setOpenMenuTestId(null);
    const res = await fetch(`/api/admin/reading/tests/${testId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_published: nextPublished }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setStatus(data.error || "Could not update the test.");
      return;
    }
    await refreshTests();
    if (selectedId === testId) {
      await refreshFull(testId);
    }
    setStatus(nextPublished ? "Test published successfully." : "Test unpublished successfully.");
  };

  const onAddPassage = async () => {
    if (!full) return;
    const title = window.prompt("Passage title?", "Passage 1") || "";
    const res = await fetch("/api/admin/reading/passages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        test_id: full.test.id,
        title: title.trim(),
        passage_text: "",
        order_no: sortedPassages.length,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setStatus(data.error || "Could not create the passage.");
      return;
    }
    await refreshFull(full.test.id);
    setStatus("Passage created successfully.");
  };

  const onSavePassage = async (p: ReadingPassagePublic): Promise<boolean> => {
    const res = await fetch(`/api/admin/reading/passages/${p.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: p.title,
        passage_text: p.passage_text,
        passage_image: p.passage_image?.trim() || null,
        order_no: p.order_no,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setStatus(data.error || "Could not update the passage.");
      return false;
    }
    if (full) await refreshFull(full.test.id);
    setStatus("Passage saved successfully.");
    return true;
  };

  const onDeletePassage = async (passageId: string) => {
    if (!window.confirm("Delete this passage and all of its questions?")) return;
    const res = await fetch(`/api/admin/reading/passages/${passageId}`, { method: "DELETE" });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setStatus(data.error || "Could not delete the passage.");
      return;
    }
    if (full) await refreshFull(full.test.id);
    setStatus("Passage deleted successfully.");
  };

  const onAddQuestion = async (
    passageId: string,
    draft?: NewQuestionDraft,
    opts?: AddQuestionOptions
  ): Promise<{ success: boolean; error?: string }> => {
    const existing = questionsByPassage.get(passageId) || [];
    const nextNo =
      opts?.questionNo ??
      (existing.length ? Math.max(...existing.map((q) => q.question_no)) + 1 : 1);
    const nextOrder = opts?.orderNo ?? existing.length;
    const questionType = draft?.question_type ?? "mcq";
    const questionText = (draft?.question_text || "").trim() || "New question";
    const count = Math.max(1, Math.min(20, Number(draft?.item_count ?? 3)));
    const mcqOptions = Array.from({ length: Math.max(2, count) }, (_, i) =>
      `Option ${String.fromCharCode(65 + (i % 26))}${i >= 26 ? ` ${Math.floor(i / 26) + 1}` : ""}`
    );
    const matchingLeft = Array.from({ length: Math.max(2, count) }, (_, i) => `Item ${i + 1}`);
    const matchingRight = Array.from({ length: Math.max(2, count) }, (_, i) => `Match ${i + 1}`);
    const defaultGaps = Array.from({ length: Math.max(1, count) }, (_, i) => `Blank ${i + 1}`);
    const defaultGapAnswerMap = Object.fromEntries(defaultGaps.map((_, i) => [String(i), ""]));
    const matchingAnswerMap = Object.fromEntries(matchingLeft.map((_, i) => [String(i), String(i)]));
    let fillingTheGapsPayload: { options: unknown; correct_answer: string } | null = null;
    if (questionType === "filling_the_gaps" && draft?.gap_prompts && draft.gap_prompts.length > 0) {
      const promptsRaw = draft.gap_prompts.map((x) => String(x ?? ""));
      const answersRaw = (draft.gap_answers ?? []).map((x) => String(x ?? ""));
      const n = promptsRaw.length;
      const blanks = promptsRaw.map((p, i) => p.trim() || `Blank ${i + 1}`);
      const gapAnswerMap: Record<string, ReturnType<typeof parseGapCorrectInput>> = {};
      for (let i = 0; i < n; i++) {
        gapAnswerMap[String(i)] = parseGapCorrectInput(answersRaw[i] ?? "");
      }
      fillingTheGapsPayload = {
        options: { blanks },
        correct_answer: stringifyGapCorrectAnswers(gapAnswerMap),
      };
    }
    const defaultsByType: Record<ReadingQuestionType, { options: unknown; correct_answer: string }> = {
      mcq: { options: mcqOptions, correct_answer: mcqOptions[0] || "" },
      true_false_not_given: { options: null, correct_answer: "TRUE" },
      filling_the_gaps: fillingTheGapsPayload ?? {
        options: { blanks: defaultGaps },
        correct_answer: JSON.stringify(defaultGapAnswerMap),
      },
      note_completion: { options: null, correct_answer: "" },
      short_answer: { options: null, correct_answer: "" },
      matching: {
        options: { left: matchingLeft, right: matchingRight },
        correct_answer: JSON.stringify(matchingAnswerMap),
      },
    };
    const defaults = defaultsByType[questionType];
    const payload: Record<string, unknown> = {
      passage_id: passageId,
      question_no: nextNo,
      question_type: questionType,
      question_text: questionText,
      options: defaults.options,
      correct_answer: defaults.correct_answer,
      explanation: "",
      order_no: nextOrder,
    };
    if (opts?.questionGroupId !== undefined && opts.questionGroupId !== null) {
      const g = opts.questionGroupId.trim();
      if (g) payload.question_group_id = g;
    }
    const res = await fetch("/api/admin/reading/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      const err = data.error || "Could not create the question.";
      setStatus(err);
      return { success: false, error: err };
    }
    const testIdToRefresh = full?.test.id ?? selectedId;
    if (testIdToRefresh && !opts?.skipRefresh) {
      const refreshed = await refreshFull(testIdToRefresh);
      if (!refreshed) {
        const err = "Question may have been created, but the list could not be refreshed.";
        setStatus(err);
        return { success: false, error: err };
      }
      setStatus("Question created successfully.");
    }
    return { success: true };
  };

  const onSaveQuestion = async (q: ReadingQuestionAdmin, optionsRaw: string): Promise<boolean> => {
    let options: unknown;
    if (optionsRaw.trim()) {
      try {
        options = parseOptionsInput(optionsRaw);
      } catch {
        setStatus("Please check the options format.");
        return false;
      }
    } else {
      options = null;
    }
    const res = await fetch(`/api/admin/reading/questions/${q.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question_no: q.question_no,
        question_type: q.question_type,
        question_text: q.question_text,
        options,
        correct_answer: q.correct_answer,
        explanation: q.explanation,
        order_no: q.order_no,
        question_group_id: q.question_group_id ?? null,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setStatus(data.error || "Could not update the question.");
      return false;
    }
    if (full) await refreshFull(full.test.id);
    setStatus("Question saved successfully.");
    return true;
  };

  const onDeleteQuestion = async (questionId: string) => {
    if (!window.confirm("Delete this question?")) return;
    const res = await fetch(`/api/admin/reading/questions/${questionId}`, { method: "DELETE" });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setStatus(data.error || "Could not delete the question.");
      return;
    }
    if (full) await refreshFull(full.test.id);
    setStatus("Question deleted successfully.");
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {focusedTestId ? (
        <div className="space-y-1">
          <p className="text-sm">
            <Link
              className="font-medium text-[#1f2d57] underline"
              href={`/admin/mock-tests/${activeCategory}`}
            >
              ← Back to {MOCK_TEST_CATEGORY_LABELS[activeCategory]} tests
            </Link>
          </p>
          <h1 className="text-xl font-bold text-[#1f2d57]">Edit test</h1>
          {full ? (
            <p className="text-sm text-[#6e7b9a]">
              <span className="font-medium text-[#334164]">{full.test.title}</span>
              {full.test.is_published ? " · Published" : " · Draft"}
            </p>
          ) : null}
        </div>
      ) : null}

      {status ? (
        <div
          className={`rounded-xl border px-3 py-2 text-sm ${
            status.toLowerCase().includes("success") || status.startsWith("Saved")
              ? "border-emerald-200 bg-emerald-50 text-emerald-950"
              : "border-amber-200 bg-amber-50 text-amber-950"
          }`}
          role="status"
        >
          {status}
        </div>
      ) : null}

      {!focusedTestId ? (
        <>
          <p className="text-sm">
            <Link className="font-medium text-[#1f2d57] underline" href="/admin/mock-tests">
              ← Mock test overview
            </Link>{" "}
            <span className="text-[#6e7b9a]">(all skills explained)</span>
          </p>
          <div>
            <h1 className="text-xl font-bold text-[#1f2d57]">
              Mock Test — {MOCK_TEST_CATEGORY_LABELS[activeCategory]}
            </h1>
            <p className="mt-1 text-sm text-[#6e7b9a]">
              Supabase-backed passages and questions. Tests marked published appear on{" "}
              <Link className="font-medium text-[#1f2d57] underline" href="/mock-tests">
                /mock-tests
              </Link>{" "}
              and{" "}
              <Link className="font-medium text-[#1f2d57] underline" href="/reading/practice">
                /reading/practice
              </Link>
              .
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 text-sm text-[#1a3d2e]">
            <p className="font-semibold">Publish on the website</p>
            <p className="mt-1 text-[#2d4a3e]">
              When you create a test, keep <strong>Published on public mock test page</strong> checked (on by default),
              or open <strong>Test settings</strong> below after selecting a test and turn it on, then click{" "}
              <strong>Save test settings</strong>.
            </p>
          </div>

          <form onSubmit={onCreateTest} className="rounded-2xl border border-[#dce5f5] bg-white p-4 shadow-sm">
            <p className="text-sm font-semibold text-[#1f2d57]">New {MOCK_TEST_CATEGORY_LABELS[activeCategory]} test</p>
            <div className="mt-3 grid items-start gap-3 md:grid-cols-3">
              <label className="grid gap-1 text-sm">
                <span className="font-medium text-[#1f2d57]">Title</span>
                <input
                  className={ADMIN_FIELD_INPUT}
                  placeholder="e.g. Cambridge 18 Test 2 Reading"
                  value={newTestTitle}
                  onChange={(e) => {
                    const next = e.target.value;
                    setNewTestTitle(next);
                    if (!newSlugManual.current) {
                      setNewTestSlug(uniqueSlugFromTitle(next, existingSlugs));
                    }
                  }}
                />
              </label>
              <label className="grid gap-1 text-sm">
                <span className="font-medium text-[#1f2d57]">Slug</span>
                <input
                  className={ADMIN_FIELD_INPUT}
                  placeholder="auto-from-title"
                  value={newTestSlug}
                  onChange={(e) => {
                    newSlugManual.current = true;
                    setNewTestSlug(e.target.value);
                  }}
                />
                <span className="text-xs text-[#6e7b9a]">Generated from title; unique if a slug already exists.</span>
              </label>
              <label className="flex cursor-pointer items-start gap-2 text-sm md:col-span-3">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={newTestPublished}
                  onChange={(e) => setNewTestPublished(e.target.checked)}
                />
                <span>
                  <span className="font-medium text-[#1f2d57]">Published on public mock test page</span>
                  <span className="mt-0.5 block text-xs font-normal text-[#6e7b9a]">
                    Uncheck to save as draft (hidden from students).
                  </span>
                </span>
              </label>
            </div>
            <button
              type="submit"
              className="mt-3 cursor-pointer rounded-full bg-[#1f2d57] px-4 py-2 text-sm font-semibold !text-white"
            >
              Create test
            </button>
          </form>

          <div className="rounded-2xl border border-[#dce5f5] bg-white p-4 shadow-sm">
            <label className="text-sm font-semibold text-[#1f2d57]">Tests</label>
            <div className="mt-2 space-y-2">
              {tests.length === 0 ? (
                <p className="rounded-xl border border-[#d8e2f5] px-3 py-2 text-sm text-[#6e7b9a]">
                  No tests yet. Create your first test above.
                </p>
              ) : (
                tests.map((t) => {
              const active = t.id === selectedId;
              const open = openMenuTestId === t.id;
              return (
                <div
                  key={t.id}
                  className={`relative flex items-center justify-between rounded-xl border px-3 py-2 ${
                    active ? "border-[#1f2d57] bg-[#f6f8ff]" : "border-[#d8e2f5] bg-white"
                  }`}
                >
                  <button
                    type="button"
                    className="min-w-0 flex-1 text-left"
                    onClick={() => {
                      setSelectedId(t.id);
                      setOpenMenuTestId(null);
                    }}
                  >
                    <p className="truncate text-sm font-medium text-[#1f2d57]">{t.title}</p>
                    <p className="text-xs text-[#6e7b9a]">{t.is_published ? "Published" : "Draft"}</p>
                  </button>
                  <button
                    type="button"
                    className="ml-2 rounded-md border border-[#d8e2f5] px-2 py-1 text-sm text-[#334164]"
                    aria-label="Test actions"
                    onClick={() => setOpenMenuTestId((prev) => (prev === t.id ? null : t.id))}
                  >
                    ⋯
                  </button>
                  {open ? (
                    <div className="absolute right-2 top-11 z-20 w-48 rounded-lg border border-[#d8e2f5] bg-white p-1 shadow-lg">
                      <Link
                        href={`/admin/mock-tests/${t.mock_category}/edit/${t.id}`}
                        className="block rounded-md px-3 py-2 text-sm text-[#1f2d57] hover:bg-[#f3f6ff]"
                        onClick={() => setOpenMenuTestId(null)}
                      >
                        Edit in new page
                      </Link>
                      <button
                        type="button"
                        className="w-full rounded-md px-3 py-2 text-left text-sm text-[#1f2d57] hover:bg-[#f3f6ff]"
                        onClick={() => void onTogglePublishedForTest(t.id, !t.is_published)}
                      >
                        {t.is_published ? "Unpublish" : "Publish"}
                      </button>
                      <button
                        type="button"
                        className="w-full rounded-md px-3 py-2 text-left text-sm text-rose-700 hover:bg-rose-50"
                        onClick={() => void onDeleteTestById(t.id)}
                      >
                        Delete test
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </div>
        </>
      ) : null}

      {focusedTestId && !full ? (
        <div className="rounded-2xl border border-[#dce5f5] bg-white p-4 text-sm text-[#6e7b9a] shadow-sm">
          {status || "Loading…"}
        </div>
      ) : null}

      {full ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#dce5f5] bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[#1f2d57]">
                Test settings <span className="font-normal text-[#6e7b9a]">(publish / unpublish here)</span>
              </p>
              <button
                type="button"
                className="rounded-lg border border-rose-200 px-3 py-1.5 text-sm text-rose-700"
                onClick={() => void onDeleteTest()}
              >
                Delete test
              </button>
            </div>
            <TestMetaForm
              key={`${full.test.id}-${full.test.title}-${full.test.slug ?? ""}-${full.test.is_published}-${full.test.mock_category}-${full.test.explanation_pdf_url}`}
              test={full.test}
              existingSlugs={existingSlugs}
              saving={savingMeta}
              onSave={(patch) => void onUpdateTestMeta(patch)}
            />
            <p className="mt-2 break-all text-xs text-[#6e7b9a]">Test id: {full.test.id}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-[#1f2d57]">Passages &amp; questions</h2>
            <button
              type="button"
              className="rounded-full border border-[#d8e2f5] bg-white px-4 py-2 text-sm font-medium"
              onClick={() => void onAddPassage()}
            >
              + Passage
            </button>
          </div>

          {sortedPassages.length === 0 ? (
            <p className="text-sm text-[#6e7b9a]">No passages yet. Add one to start.</p>
          ) : null}

          {sortedPassages.map((p) => (
            <PassageEditorCard
              key={p.id}
              passage={p}
              questions={questionsByPassage.get(p.id) || []}
              onSavePassage={onSavePassage}
              onDeletePassage={() => void onDeletePassage(p.id)}
              onAddQuestion={(draft, opts) => onAddQuestion(p.id, draft, opts)}
              onSaveQuestion={onSaveQuestion}
              onDeleteQuestion={(qid) => void onDeleteQuestion(qid)}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function TestMetaForm({
  test,
  existingSlugs,
  saving = false,
  onSave,
}: {
  test: ReadingTestSummary;
  existingSlugs: string[];
  saving?: boolean;
  onSave: (
    patch: Partial<{
      title: string;
      slug: string | null;
      is_published: boolean;
      mock_category: MockTestCategory;
      explanation_pdf_url: string;
    }>
  ) => void;
}) {
  const [title, setTitle] = useState(test.title);
  const [slug, setSlug] = useState(test.slug || "");
  const [published, setPublished] = useState(test.is_published);
  const [category, setCategory] = useState<MockTestCategory>(test.mock_category);
  const [explanationPdfUrl, setExplanationPdfUrl] = useState(test.explanation_pdf_url || "");
  const [pdfUploadStatus, setPdfUploadStatus] = useState("");
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const slugManual = useRef(Boolean(test.slug?.trim()));

  const onExplanationPdfUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingPdf(true);
    setPdfUploadStatus("Uploading PDF…");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload-reading-pdf", { method: "POST", body: formData });
      const data = (await res.json()) as { ok?: boolean; url?: string; error?: string };
      if (!res.ok || !data.ok || !data.url) {
        throw new Error(data.error || "Upload failed.");
      }
      setExplanationPdfUrl(data.url);
      setPdfUploadStatus("PDF uploaded. Click Save test settings to apply.");
    } catch (err) {
      setPdfUploadStatus(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploadingPdf(false);
      event.target.value = "";
    }
  };

  return (
    <div className="mt-3 grid items-start gap-3 md:grid-cols-3">
      <label className="grid gap-1 text-sm">
        <span className="font-medium text-[#1f2d57]">Title</span>
        <input
          className={ADMIN_FIELD_INPUT}
          value={title}
          onChange={(e) => {
            const next = e.target.value;
            setTitle(next);
            if (!slugManual.current) {
              setSlug(uniqueSlugFromTitle(next, existingSlugs, test.slug));
            }
          }}
        />
      </label>
      <label className="grid gap-1 text-sm">
        <span className="font-medium text-[#1f2d57]">Slug</span>
        <input
          className={ADMIN_FIELD_INPUT}
          placeholder="auto-from-title"
          value={slug}
          onChange={(e) => {
            slugManual.current = true;
            setSlug(e.target.value);
          }}
        />
        <span className="text-xs text-[#6e7b9a]">Auto-updates from title until you edit this field.</span>
      </label>
      <label className="flex cursor-pointer items-start gap-2 text-sm md:col-span-3">
        <input type="checkbox" className="mt-1" checked={published} onChange={(e) => setPublished(e.target.checked)} />
        <span>
          <span className="font-medium text-[#1f2d57]">Published on public mock test page</span>
          <span className="mt-0.5 block text-xs font-normal text-[#6e7b9a]">
            Shows on /mock-tests and /reading/practice. Off = draft only.
          </span>
        </span>
      </label>
      {MOCK_TEST_CATEGORIES_LIVE.length > 1 ? (
        <label className="md:col-span-3 grid gap-1 text-sm">
          <span className="font-medium text-[#1f2d57]">Skill (menu group)</span>
          <select
            className="rounded-xl border border-[#d8e2f5] px-3 py-2"
            value={category}
            onChange={(e) => setCategory(e.target.value as MockTestCategory)}
          >
            {MOCK_TEST_CATEGORY_KEYS.map((key) => (
              <option key={key} value={key}>
                {MOCK_TEST_CATEGORY_LABELS[key]}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <div className="md:col-span-3 rounded-xl border border-[#d8e2f5] bg-[#fbfcff] p-3">
        <p className="text-sm font-semibold text-[#1f2d57]">Full explanation PDF (mock test download)</p>
        <p className="mt-1 text-xs text-[#6e7b9a]">
          Students see a download button on the mock test page when this PDF is saved. Upload answers / explanations
          here (PDF only, max 100MB).
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className="cursor-pointer rounded-full border border-[#d8e2f5] bg-white px-4 py-2 text-sm font-medium text-[#1f2d57] hover:bg-[#f0f4ff]">
            {uploadingPdf ? "Uploading…" : "Upload PDF"}
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              disabled={uploadingPdf || saving}
              onChange={(e) => void onExplanationPdfUpload(e)}
            />
          </label>
          {explanationPdfUrl ? (
            <>
              <a
                href={explanationPdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-[#1f2d57] underline"
              >
                Preview PDF
              </a>
              <button
                type="button"
                className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs text-rose-700"
                disabled={saving || uploadingPdf}
                onClick={() => {
                  setExplanationPdfUrl("");
                  setPdfUploadStatus("PDF removed. Save test settings to clear on the website.");
                }}
              >
                Remove PDF
              </button>
            </>
          ) : (
            <span className="text-xs text-[#6e7b9a]">No PDF linked yet</span>
          )}
        </div>
        {pdfUploadStatus ? <p className="mt-2 text-xs text-[#5b6877]">{pdfUploadStatus}</p> : null}
      </div>
      <button
        type="button"
        className="md:col-span-3 cursor-pointer rounded-full bg-[#1f2d57] px-4 py-2 text-sm font-semibold !text-white disabled:cursor-not-allowed disabled:opacity-60"
        disabled={saving || !title.trim()}
        onClick={() => {
          onSave({
            title: title.trim(),
            slug: slug.trim() || uniqueSlugFromTitle(title.trim(), existingSlugs, test.slug) || null,
            is_published: published,
            explanation_pdf_url: explanationPdfUrl.trim(),
            ...(MOCK_TEST_CATEGORIES_LIVE.length > 1 ? { mock_category: category } : {}),
          });
        }}
      >
        {saving ? "Saving…" : "Save test settings"}
      </button>
    </div>
  );
}

function PassageEditorCard({
  passage,
  questions,
  onSavePassage,
  onDeletePassage,
  onAddQuestion,
  onSaveQuestion,
  onDeleteQuestion,
}: {
  passage: ReadingPassagePublic;
  questions: ReadingQuestionAdmin[];
  onSavePassage: (p: ReadingPassagePublic) => Promise<boolean>;
  onDeletePassage: () => void;
  onAddQuestion: (
    draft: NewQuestionDraft,
    opts?: AddQuestionOptions
  ) => Promise<{ success: boolean; error?: string }>;
  onSaveQuestion: (q: ReadingQuestionAdmin, optionsRaw: string) => Promise<boolean>;
  onDeleteQuestion: (id: string) => void;
}) {
  const [draft, setDraft] = useState(passage);
  const [passageSaving, setPassageSaving] = useState(false);
  const [passageFeedback, setPassageFeedback] = useState<null | { ok: boolean; text: string }>(null);
  const [showCreateQuestionModal, setShowCreateQuestionModal] = useState(false);
  const [editQuestionId, setEditQuestionId] = useState<string | null>(null);
  const [newQuestionType, setNewQuestionType] = useState<ReadingQuestionType>("mcq");
  const [newQuestionText, setNewQuestionText] = useState("New question");
  const [newItemCount, setNewItemCount] = useState(3);
  /** When type is Filling the gaps: several questions in one popup, each with its own text + blanks. */
  const [gapCreateBlocks, setGapCreateBlocks] = useState<GapCreateBlock[]>([]);
  const [createQuestionBusy, setCreateQuestionBusy] = useState(false);
  const [createQuestionError, setCreateQuestionError] = useState<string | null>(null);
  const asksForCount = newQuestionType === "mcq" || newQuestionType === "matching";
  const countLabel =
    newQuestionType === "mcq" ? "How many options?" : "How many matching rows?";

  useEffect(() => {
    const timer = window.setTimeout(() => setDraft(passage), 0);
    return () => window.clearTimeout(timer);
  }, [passage]);

  useEffect(() => {
    if (!editQuestionId) return;
    if (!questions.some((q) => q.id === editQuestionId)) {
      setEditQuestionId(null);
    }
  }, [editQuestionId, questions]);

  const questionClusters = useMemo(() => buildAdminQuestionClusters(questions), [questions]);

  const handleSavePassage = async () => {
    setPassageFeedback(null);
    setPassageSaving(true);
    try {
      const ok = await onSavePassage(draft);
      if (ok) {
        setPassageFeedback({ ok: true, text: "Passage saved successfully." });
        window.setTimeout(() => setPassageFeedback(null), 5000);
      } else {
        setPassageFeedback({
          ok: false,
          text: "Could not update the passage. See the message under Select test.",
        });
      }
    } finally {
      setPassageSaving(false);
    }
  };

  const openCreateModalForType = (type: ReadingQuestionType) => {
    setCreateQuestionError(null);
    setNewQuestionType(type);
    setNewQuestionText("New question");
    if (type === "mcq") {
      setNewItemCount(3);
      setGapCreateBlocks([]);
    }
    if (type === "filling_the_gaps") {
      setGapCreateBlocks([
        { localId: crypto.randomUUID(), questionText: "New question", gapRows: defaultGapModalRows() },
      ]);
    }
    setShowCreateQuestionModal(true);
  };

  const openAnotherGapQuestionAfterSave = () => {
    setCreateQuestionError(null);
    setNewQuestionType("filling_the_gaps");
    setNewQuestionText("New question");
    setGapCreateBlocks([
      { localId: crypto.randomUUID(), questionText: "New question", gapRows: defaultGapModalRows() },
    ]);
    setShowCreateQuestionModal(true);
  };

  const resetCreateModalAfterSuccess = () => {
    setNewQuestionText("New question");
    setNewQuestionType("mcq");
    setNewItemCount(3);
    setGapCreateBlocks([]);
  };

  return (
    <div className="rounded-2xl border border-[#dce5f5] bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-[#1f2d57]">Passage</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded-lg border border-[#d8e2f5] px-3 py-1.5 text-sm"
            onClick={() => openCreateModalForType("mcq")}
          >
            + Create Question
          </button>
          <button
            type="button"
            className="rounded-lg border border-[#bcd0f8] bg-[#f6f9ff] px-3 py-1.5 text-sm font-medium text-[#1f2d57]"
            title="Add another gap-fill question for this passage"
            onClick={() => openCreateModalForType("filling_the_gaps")}
          >
            + Filling the gaps
          </button>
          <button
            type="button"
            className="rounded-lg border border-rose-200 px-3 py-1.5 text-sm text-rose-700"
            onClick={onDeletePassage}
          >
            Delete passage
          </button>
        </div>
      </div>
      <div className="mt-3 grid gap-2 md:grid-cols-2">
        <label className="text-xs text-[#6e7b9a]">
          Title
          <input
            className="mt-1 w-full rounded-xl border border-[#d8e2f5] px-3 py-2 text-sm"
            value={draft.title}
            onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
          />
        </label>
        <label className="text-xs text-[#6e7b9a]">
          Order
          <input
            type="number"
            className="mt-1 w-full rounded-xl border border-[#d8e2f5] px-3 py-2 text-sm"
            value={draft.order_no}
            onChange={(e) => setDraft((d) => ({ ...d, order_no: Number(e.target.value) }))}
          />
        </label>
      </div>
      <label className="mt-2 block text-xs text-[#6e7b9a]">
        Image URL (optional)
        <input
          className="mt-1 w-full rounded-xl border border-[#d8e2f5] px-3 py-2 text-sm"
          value={draft.passage_image || ""}
          onChange={(e) => setDraft((d) => ({ ...d, passage_image: e.target.value || null }))}
        />
      </label>
      <label className="mt-2 block text-xs text-[#6e7b9a]">
        Passage text
        <textarea
          className="mt-1 min-h-[140px] w-full rounded-xl border border-[#d8e2f5] px-3 py-2 text-sm"
          value={draft.passage_text}
          onChange={(e) => setDraft((d) => ({ ...d, passage_text: e.target.value }))}
        />
      </label>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={passageSaving}
          className="cursor-pointer rounded-full bg-[#1f2d57] px-4 py-2 text-sm font-semibold !text-white disabled:opacity-60"
          onClick={() => void handleSavePassage()}
        >
          {passageSaving ? "Saving…" : "Save passage"}
        </button>
        <span className="text-xs text-[#6e7b9a]">Click after editing title or passage text.</span>
      </div>
      {passageFeedback ? (
        <p
          className={`mt-2 rounded-lg px-3 py-2 text-sm ${
            passageFeedback.ok ? "border border-emerald-200 bg-emerald-50 text-emerald-900" : "border border-rose-200 bg-rose-50 text-rose-900"
          }`}
          role="status"
        >
          {passageFeedback.text}
        </p>
      ) : null}

      <div className="mt-6 space-y-3 border-t border-[#eef2f9] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-[#1f2d57]">Questions</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded-lg border border-[#d8e2f5] bg-white px-2.5 py-1 text-xs font-medium text-[#334164]"
              onClick={() => openCreateModalForType("mcq")}
            >
              + Question
            </button>
            <button
              type="button"
              className="rounded-lg border border-[#bcd0f8] bg-[#f6f9ff] px-2.5 py-1 text-xs font-medium text-[#1f2d57]"
              title="Add a new Filling the gaps question to this passage"
              onClick={() => openCreateModalForType("filling_the_gaps")}
            >
              + Filling the gaps
            </button>
          </div>
        </div>
        <p className="text-xs text-[#6e7b9a]">
          Each list row is one numbered question (Q1, Q2, …). Several gap questions added in one popup are grouped in a
          single box. Use <strong className="font-medium text-[#334164]">+ Filling the gaps</strong> here or above to add{" "}
          <em>another</em> gap set; use <strong className="font-medium text-[#334164]">+ Add blank</strong> inside a question
          only for multiple blanks in the <em>same</em> question.
        </p>
        {questions.length === 0 ? <p className="text-sm text-[#6e7b9a]">No questions yet.</p> : null}
        <ul className="space-y-2">
          {questionClusters.map((cluster) =>
            cluster.kind === "single" ? (
              <QuestionListRow
                key={cluster.question.id}
                question={cluster.question}
                onEdit={() => setEditQuestionId(cluster.question.id)}
                onDelete={() => void onDeleteQuestion(cluster.question.id)}
              />
            ) : (
              <li key={cluster.groupId} className="list-none">
                <div className="space-y-2 rounded-xl border-2 border-[#bcd0f8] bg-[#f5f9ff] p-3">
                  <p className="text-xs font-semibold text-[#1f2d57]">
                    Filling the gaps — same batch ({cluster.items.length} questions, Q{cluster.items[0]?.question_no}–
                    {cluster.items[cluster.items.length - 1]?.question_no})
                  </p>
                  <ul className="space-y-2">
                    {cluster.items.map((q) => (
                      <QuestionListRow
                        key={q.id}
                        question={q}
                        onEdit={() => setEditQuestionId(q.id)}
                        onDelete={() => void onDeleteQuestion(q.id)}
                      />
                    ))}
                  </ul>
                </div>
              </li>
            )
          )}
        </ul>
      </div>
      {editQuestionId ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#d8e2f5] bg-white p-4 shadow-xl">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
              <h3 className="text-base font-semibold text-[#1f2d57]">Edit question</h3>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="rounded-md border border-rose-200 px-2 py-1 text-xs text-rose-700"
                  onClick={() => {
                    if (!window.confirm("Delete this question?")) return;
                    onDeleteQuestion(editQuestionId);
                    setEditQuestionId(null);
                  }}
                >
                  Delete
                </button>
                <button
                  type="button"
                  className="rounded-md border border-[#d8e2f5] px-2 py-1 text-xs"
                  onClick={() => setEditQuestionId(null)}
                >
                  Close
                </button>
              </div>
            </div>
            {(() => {
              const q = questions.find((x) => x.id === editQuestionId);
              if (!q) return null;
              return (
                <QuestionEditorForm
                  key={q.id}
                  question={q}
                  onSave={onSaveQuestion}
                  onClose={() => setEditQuestionId(null)}
                  onAfterSaveAddGapQuestion={
                    q.question_type === "filling_the_gaps" ? openAnotherGapQuestionAfterSave : undefined
                  }
                />
              );
            })()}
          </div>
        </div>
      ) : null}
      {showCreateQuestionModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#d8e2f5] bg-white p-4 shadow-xl">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[#1f2d57]">Add new question</h3>
                {newQuestionType === "filling_the_gaps" ? (
                  <p className="mt-1 text-xs text-[#6e7b9a]">
                    Add several gap questions below; each becomes Qn+1, Qn+2, … and appears in one grouped box if you add
                    more than one here. Each card can have multiple blanks.
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                className="rounded-md border border-[#d8e2f5] px-2 py-1 text-xs"
                onClick={() => {
                  setCreateQuestionError(null);
                  setShowCreateQuestionModal(false);
                }}
              >
                Close
              </button>
            </div>
            <label className="block text-xs text-[#6e7b9a]">
              Question type
              <select
                className="mt-1 w-full rounded-lg border border-[#d8e2f5] px-2 py-1.5 text-sm"
                value={newQuestionType}
                onChange={(e) => {
                  const next = e.target.value as ReadingQuestionType;
                  setNewQuestionType(next);
                  if (next === "mcq" && newItemCount < 2) setNewItemCount(2);
                  if (next === "filling_the_gaps") {
                    setGapCreateBlocks((blocks) =>
                      blocks.length > 0
                        ? blocks
                        : [
                            {
                              localId: crypto.randomUUID(),
                              questionText: newQuestionText.trim() || "New question",
                              gapRows: defaultGapModalRows(),
                            },
                          ]
                    );
                  } else {
                    setGapCreateBlocks([]);
                  }
                }}
              >
                {READING_QUESTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {QUESTION_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </label>
            {newQuestionType !== "filling_the_gaps" ? (
              <div className="mt-2 block text-xs text-[#6e7b9a]">
                Question text
                <RichTextQuestionEditor
                  value={newQuestionText}
                  onChange={setNewQuestionText}
                  minHeight="84px"
                />
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                {gapCreateBlocks.map((block, blockIdx) => (
                  <div
                    key={block.localId}
                    className="rounded-xl border border-[#d8e2f5] bg-[#fbfcff] p-3 shadow-sm"
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#334164]">
                        Gap question {blockIdx + 1}
                        {gapCreateBlocks.length > 1 ? ` of ${gapCreateBlocks.length}` : ""}
                      </p>
                      <button
                        type="button"
                        className="rounded-lg border border-rose-200 px-2 py-1 text-xs text-rose-700 disabled:opacity-40"
                        disabled={gapCreateBlocks.length <= 1}
                        onClick={() =>
                          setGapCreateBlocks((blocks) => blocks.filter((b) => b.localId !== block.localId))
                        }
                      >
                        Remove question
                      </button>
                    </div>
                    <div className="block text-xs text-[#6e7b9a]">
                      Question text
                      <RichTextQuestionEditor
                        value={block.questionText}
                        onChange={(v) => {
                          setGapCreateBlocks((blocks) =>
                            blocks.map((b) => (b.localId === block.localId ? { ...b, questionText: v } : b))
                          );
                        }}
                        minHeight="72px"
                      />
                    </div>
                    <div className="mt-3 rounded-lg border border-[#d8e2f5] bg-white p-2">
                      <div className="mb-2 flex items-center justify-between">
                        <p className="text-[11px] font-semibold text-[#334164]">Blanks for this question</p>
                        <button
                          type="button"
                          className="rounded-lg border border-[#d8e2f5] px-2 py-1 text-xs"
                          onClick={() =>
                            setGapCreateBlocks((blocks) =>
                              blocks.map((b) =>
                                b.localId === block.localId
                                  ? {
                                      ...b,
                                      gapRows: [
                                        ...b.gapRows,
                                        { prompt: `Blank ${b.gapRows.length + 1}`, answer: "" },
                                      ],
                                    }
                                  : b
                              )
                            )
                          }
                        >
                          + Add blank
                        </button>
                      </div>
                      <div className="space-y-2">
                        {block.gapRows.map((row, idx) => (
                          <div key={`${block.localId}-gap-${idx}`} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                            <input
                              className="rounded-lg border border-[#d8e2f5] px-2 py-1.5 text-sm"
                              placeholder={`Label / hint ${idx + 1}`}
                              value={row.prompt}
                              onChange={(e) => {
                                const v = e.target.value;
                                setGapCreateBlocks((blocks) =>
                                  blocks.map((b) =>
                                    b.localId === block.localId
                                      ? {
                                          ...b,
                                          gapRows: b.gapRows.map((r, j) =>
                                            j === idx ? { ...r, prompt: v } : r
                                          ),
                                        }
                                      : b
                                  )
                                );
                              }}
                            />
                            <input
                              className="rounded-lg border border-[#d8e2f5] px-2 py-1.5 text-sm"
                              placeholder="e.g. deer, antlers"
                              value={row.answer}
                              onChange={(e) => {
                                const v = e.target.value;
                                setGapCreateBlocks((blocks) =>
                                  blocks.map((b) =>
                                    b.localId === block.localId
                                      ? {
                                          ...b,
                                          gapRows: b.gapRows.map((r, j) =>
                                            j === idx ? { ...r, answer: v } : r
                                          ),
                                        }
                                      : b
                                  )
                                );
                              }}
                            />
                            <button
                              type="button"
                              className="rounded-lg border border-rose-200 px-2 py-1 text-xs text-rose-700"
                              disabled={block.gapRows.length <= 1}
                              onClick={() =>
                                setGapCreateBlocks((blocks) =>
                                  blocks.map((b) =>
                                    b.localId === block.localId
                                      ? {
                                          ...b,
                                          gapRows: b.gapRows.filter((_, j) => j !== idx),
                                        }
                                      : b
                                  )
                                )
                              }
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                      <p className="mt-2 text-[11px] text-[#6e7b9a]">
                        Multiple accepted answers: use commas (e.g. <span className="font-medium text-[#334164]">deer, antlers</span>
                        ).
                      </p>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  className="w-full rounded-lg border border-dashed border-[#bcd0f8] bg-[#f6f9ff] py-2 text-sm font-medium text-[#1f2d57]"
                  onClick={() =>
                    setGapCreateBlocks((blocks) => [
                      ...blocks,
                      { localId: crypto.randomUUID(), questionText: "New question", gapRows: defaultGapModalRows() },
                    ])
                  }
                >
                  + Add another gap question (same popup)
                </button>
              </div>
            )}
            <p className="mt-2 text-xs text-[#6e7b9a]">
              Tip: Create it quickly here, then use ⋯ → Edit on the question list to fine-tune.
            </p>
            {asksForCount ? (
              <label className="mt-2 block text-xs text-[#6e7b9a]">
                {countLabel}
                <input
                  type="number"
                  min={newQuestionType === "mcq" ? 2 : 1}
                  max={20}
                  className="mt-1 w-full rounded-lg border border-[#d8e2f5] px-2 py-1.5 text-sm"
                  value={newItemCount}
                  onChange={(e) => {
                    const n = Number(e.target.value) || 1;
                    const floor = newQuestionType === "mcq" ? 2 : 1;
                    setNewItemCount(Math.max(floor, Math.min(20, n)));
                  }}
                />
              </label>
            ) : null}
            {createQuestionError ? (
              <p className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900" role="alert">
                {createQuestionError}
              </p>
            ) : null}
            <div className="mt-3 flex items-center justify-end gap-2">
              <button
                type="button"
                className="rounded-lg border border-[#d8e2f5] px-3 py-1.5 text-sm"
                disabled={createQuestionBusy}
                onClick={() => {
                  setCreateQuestionError(null);
                  setShowCreateQuestionModal(false);
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={createQuestionBusy}
                className="rounded-lg bg-[#1f2d57] px-3 py-1.5 text-sm font-semibold !text-white disabled:opacity-60"
                onClick={() => {
                  void (async () => {
                    setCreateQuestionError(null);
                    setCreateQuestionBusy(true);
                    try {
                      if (newQuestionType === "filling_the_gaps") {
                        if (gapCreateBlocks.length === 0) {
                          setCreateQuestionError("Add at least one gap question.");
                          return;
                        }
                        const n = gapCreateBlocks.length;
                        const existingCount = questions.length;
                        const baseNo = existingCount ? Math.max(...questions.map((q) => q.question_no)) + 1 : 1;
                        const baseOrder = existingCount;
                        const batchGroupId = n > 1 ? crypto.randomUUID() : null;
                        for (let i = 0; i < n; i++) {
                          const block = gapCreateBlocks[i];
                          const result = await onAddQuestion(
                            {
                              question_type: "filling_the_gaps",
                              question_text: (block.questionText || "").trim() || "New question",
                              gap_prompts: block.gapRows.map((r) => r.prompt),
                              gap_answers: block.gapRows.map((r) => r.answer),
                            },
                            {
                              questionNo: baseNo + i,
                              orderNo: baseOrder + i,
                              ...(batchGroupId ? { questionGroupId: batchGroupId } : {}),
                              skipRefresh: i < n - 1,
                            }
                          );
                          if (!result.success) {
                            setCreateQuestionError(
                              result.error ||
                                `Could not create gap question ${i + 1} of ${gapCreateBlocks.length}.`
                            );
                            return;
                          }
                        }
                        setShowCreateQuestionModal(false);
                        resetCreateModalAfterSuccess();
                        return;
                      }

                      const result = await onAddQuestion({
                        question_type: newQuestionType,
                        question_text: newQuestionText,
                        item_count: asksForCount ? newItemCount : undefined,
                      });
                      if (result.success) {
                        setShowCreateQuestionModal(false);
                        resetCreateModalAfterSuccess();
                      } else {
                        setCreateQuestionError(result.error || "Could not create the question.");
                      }
                    } catch {
                      setCreateQuestionError("Could not create the question.");
                    } finally {
                      setCreateQuestionBusy(false);
                    }
                  })();
                }}
              >
                {createQuestionBusy
                  ? "Creating…"
                  : newQuestionType === "filling_the_gaps" && gapCreateBlocks.length > 1
                    ? `Create ${gapCreateBlocks.length} gap questions`
                    : "Create question"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function QuestionListRow({
  question,
  onEdit,
  onDelete,
}: {
  question: ReadingQuestionAdmin;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const preview = questionTextPlainPreview(question.question_text) || "(No text yet)";
  const truncated = preview.length > 120 ? `${preview.slice(0, 120)}…` : preview;

  return (
    <li className="flex items-start gap-2 rounded-xl border border-[#e3ebfa] bg-[#fbfcff] px-3 py-2">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-xs font-semibold text-[#1f2d57]">Q{question.question_no}</span>
          <span className="text-[11px] font-medium text-[#62779e]">{QUESTION_TYPE_LABELS[question.question_type]}</span>
        </div>
        <p className="mt-0.5 line-clamp-2 text-sm text-[#334164]">{truncated}</p>
      </div>
      <div className="relative shrink-0 self-start">
        <button
          type="button"
          className="rounded-md border border-[#d8e2f5] px-2 py-1 text-sm text-[#334164]"
          aria-label="Question actions"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((o) => !o)}
        >
          ⋯
        </button>
        {menuOpen ? (
        <div className="absolute right-0 bottom-full z-20 mb-1 w-40 rounded-lg border border-[#d8e2f5] bg-white p-1 shadow-lg">
          <button
            type="button"
            className="w-full rounded-md px-3 py-2 text-left text-sm text-[#1f2d57] hover:bg-[#f3f6ff]"
            onClick={() => {
              setMenuOpen(false);
              onEdit();
            }}
          >
            Edit
          </button>
          <button
            type="button"
            className="w-full rounded-md px-3 py-2 text-left text-sm text-rose-700 hover:bg-rose-50"
            onClick={() => {
              setMenuOpen(false);
              if (window.confirm("Delete this question?")) onDelete();
            }}
          >
            Delete
          </button>
        </div>
        ) : null}
      </div>
    </li>
  );
}

function QuestionEditorForm({
  question,
  onSave,
  onClose,
  onAfterSaveAddGapQuestion,
}: {
  question: ReadingQuestionAdmin;
  onSave: (q: ReadingQuestionAdmin, optionsRaw: string) => Promise<boolean>;
  onClose: () => void;
  /** When set (gap questions only), show “Save & add another gap question”. */
  onAfterSaveAddGapQuestion?: () => void;
}) {
  const TFNG_CHOICES = ["TRUE", "FALSE", "NOT GIVEN"] as const;
  const DEFAULT_MCQ_OPTIONS = ["Option A", "Option B"] as const;
  const [draft, setDraft] = useState(question);
  const [optionsRaw, setOptionsRaw] = useState(() =>
    question.options == null ? "" : JSON.stringify(question.options, null, 2)
  );
  const [mcqOptions, setMcqOptions] = useState<string[]>(() => getMcqChoices(question.options));
  const [matchingLeft, setMatchingLeft] = useState<string[]>(() => parseMatchingOptions(question.options).left);
  const [matchingRight, setMatchingRight] = useState<string[]>(() => parseMatchingOptions(question.options).right);
  const [gapPrompts, setGapPrompts] = useState<string[]>(() => getGapPrompts(question.options));
  const [gapAnswers, setGapAnswers] = useState<string[]>(() => {
    const parsed = parseGapCorrectAnswers(question.correct_answer ?? "");
    const max = Math.max(getGapPrompts(question.options).length, Object.keys(parsed).length);
    return Array.from({ length: max }, (_, i) => formatGapCorrectForAdmin(parsed[String(i)]));
  });
  const [questionSaving, setQuestionSaving] = useState(false);
  const [questionFeedback, setQuestionFeedback] = useState<null | { ok: boolean; text: string }>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDraft(question);
      setOptionsRaw(question.options == null ? "" : JSON.stringify(question.options, null, 2));
      setMcqOptions(getMcqChoices(question.options));
      const matching = parseMatchingOptions(question.options);
      setMatchingLeft(matching.left);
      setMatchingRight(matching.right);
      const prompts = getGapPrompts(question.options);
      const parsed = parseGapCorrectAnswers(question.correct_answer ?? "");
      const max = Math.max(prompts.length, Object.keys(parsed).length);
      setGapPrompts(prompts);
      setGapAnswers(Array.from({ length: max }, (_, i) => formatGapCorrectForAdmin(parsed[String(i)])));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [question]);

  const setMcqOptionsAndSync = (nextOptions: string[]) => {
    setMcqOptions(nextOptions);
    const cleaned = nextOptions.map((x) => x.trim()).filter(Boolean);
    setOptionsRaw(toMcqOptionsJson(nextOptions));
    setDraft((d) => ({
      ...d,
      correct_answer: cleaned.includes(d.correct_answer) ? d.correct_answer : cleaned[0] || "",
    }));
  };

  const setMatchingAndSync = (left: string[], right: string[]) => {
    setMatchingLeft(left);
    setMatchingRight(right);
    setOptionsRaw(toMatchingOptionsJson(left, right));
  };

  const setGapsAndSync = (prompts: string[], answers: string[]) => {
    setGapPrompts(prompts);
    setGapAnswers(answers);
    setOptionsRaw(toGapOptionsJson(prompts));
    const answerMap: Record<string, ReturnType<typeof parseGapCorrectInput>> = {};
    prompts.forEach((_, i) => {
      answerMap[String(i)] = parseGapCorrectInput(answers[i] ?? "");
    });
    setDraft((d) => ({ ...d, correct_answer: stringifyGapCorrectAnswers(answerMap) }));
  };

  const handleSaveQuestion = async () => {
    setQuestionFeedback(null);
    setQuestionSaving(true);
    try {
      const ok = await onSave(draft, optionsRaw);
      if (ok) {
        setQuestionFeedback({
          ok: true,
          text: "Question saved successfully.",
        });
        window.setTimeout(() => setQuestionFeedback(null), 5000);
        onClose();
      } else {
        setQuestionFeedback({
          ok: false,
          text: "Could not update the question. See the message under Select test.",
        });
      }
    } finally {
      setQuestionSaving(false);
    }
  };

  const handleSaveThenAddAnotherGap = async () => {
    setQuestionFeedback(null);
    setQuestionSaving(true);
    try {
      const ok = await onSave(draft, optionsRaw);
      if (ok) {
        onClose();
        onAfterSaveAddGapQuestion?.();
      } else {
        setQuestionFeedback({
          ok: false,
          text: "Could not update the question. See the message under Select test.",
        });
      }
    } finally {
      setQuestionSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-[#e3ebfa] bg-[#fbfcff] p-3">
      <p className="mb-2 break-all text-[11px] text-[#6e7b9a]">Id: {draft.id}</p>
      <div className="grid gap-2 md:grid-cols-4">
        <label className="text-xs text-[#6e7b9a] md:col-span-1">
          Q#
          <input
            type="number"
            className="mt-1 w-full rounded-lg border border-[#d8e2f5] px-2 py-1.5 text-sm"
            value={draft.question_no}
            onChange={(e) => setDraft((d) => ({ ...d, question_no: Number(e.target.value) }))}
          />
        </label>
        <label className="text-xs text-[#6e7b9a] md:col-span-1">
          Order
          <input
            type="number"
            className="mt-1 w-full rounded-lg border border-[#d8e2f5] px-2 py-1.5 text-sm"
            value={draft.order_no}
            onChange={(e) => setDraft((d) => ({ ...d, order_no: Number(e.target.value) }))}
          />
        </label>
        <label className="text-xs text-[#6e7b9a] md:col-span-2">
          Type
          <select
            className="mt-1 w-full rounded-lg border border-[#d8e2f5] px-2 py-1.5 text-sm"
            value={draft.question_type}
            onChange={(e) => {
              const nextType = e.target.value as ReadingQuestionType;
              setDraft((d) => ({
                ...d,
                question_type: nextType,
                correct_answer:
                  nextType === "true_false_not_given" && !TFNG_CHOICES.includes(d.correct_answer as (typeof TFNG_CHOICES)[number])
                    ? "TRUE"
                    : d.correct_answer,
              }));
              if (nextType === "mcq") {
                const seed = mcqOptions.length > 0 ? mcqOptions : [...DEFAULT_MCQ_OPTIONS];
                setMcqOptionsAndSync(seed);
              }
              if (nextType === "matching") {
                const leftSeed = matchingLeft.length > 0 ? matchingLeft : ["Item 1", "Item 2"];
                const rightSeed = matchingRight.length > 0 ? matchingRight : ["Match 1", "Match 2"];
                setMatchingAndSync(leftSeed, rightSeed);
              }
              if (nextType === "filling_the_gaps") {
                const promptsSeed = gapPrompts.length > 0 ? gapPrompts : ["Blank 1", "Blank 2"];
                const answersSeed =
                  gapAnswers.length > 0
                    ? gapAnswers.concat(Array.from({ length: Math.max(promptsSeed.length - gapAnswers.length, 0) }).map(() => ""))
                    : promptsSeed.map(() => "");
                setGapsAndSync(promptsSeed, answersSeed);
              }
              if (nextType === "short_answer" || nextType === "note_completion" || nextType === "true_false_not_given") {
                setOptionsRaw("");
              }
            }}
          >
            {READING_QUESTION_TYPES.map((t) => (
              <option key={t} value={t}>
                {QUESTION_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="mt-2 block text-xs text-[#6e7b9a]">
        Question text
        <RichTextQuestionEditor
          value={draft.question_text}
          onChange={(html) => setDraft((d) => ({ ...d, question_text: html }))}
          minHeight="96px"
        />
      </div>
      {draft.question_type === "mcq" ? (
        <div className="mt-2 rounded-lg border border-[#d8e2f5] bg-white p-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold text-[#334164]">MCQ options</p>
            <button
              type="button"
              className="rounded-lg border border-[#d8e2f5] px-2 py-1 text-xs"
              onClick={() => setMcqOptionsAndSync([...mcqOptions, `Option ${String.fromCharCode(65 + mcqOptions.length)}`])}
            >
              + Add option
            </button>
          </div>
          <div className="space-y-2">
            {mcqOptions.map((opt, idx) => (
              <div key={`mcq-opt-${idx}`} className="flex items-center gap-2">
                <span className="w-5 text-xs text-[#6e7b9a]">{idx + 1}.</span>
                <input
                  className="w-full rounded-lg border border-[#d8e2f5] px-2 py-1.5 text-sm"
                  value={opt}
                  onChange={(e) => {
                    const next = [...mcqOptions];
                    next[idx] = e.target.value;
                    setMcqOptionsAndSync(next);
                  }}
                />
                <button
                  type="button"
                  className="rounded-lg border border-rose-200 px-2 py-1 text-xs text-rose-700"
                  onClick={() => {
                    const next = mcqOptions.filter((_, i) => i !== idx);
                    setMcqOptionsAndSync(next);
                  }}
                >
                  Remove
                </button>
              </div>
            ))}
            {mcqOptions.length === 0 ? (
              <p className="text-xs text-[#6e7b9a]">No options yet. Click “Add option”.</p>
            ) : null}
          </div>
        </div>
      ) : null}
      {draft.question_type === "matching" ? (
        <div className="mt-2 rounded-lg border border-[#d8e2f5] bg-white p-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold text-[#334164]">Matching pairs</p>
            <button
              type="button"
              className="rounded-lg border border-[#d8e2f5] px-2 py-1 text-xs"
              onClick={() =>
                setMatchingAndSync(
                  [...matchingLeft, `Left ${matchingLeft.length + 1}`],
                  [...matchingRight, `Right ${matchingRight.length + 1}`]
                )
              }
            >
              + Add row
            </button>
          </div>
          <div className="space-y-2">
            {Array.from({ length: Math.max(matchingLeft.length, matchingRight.length) }).map((_, idx) => (
              <div key={`matching-row-${idx}`} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                <input
                  className="rounded-lg border border-[#d8e2f5] px-2 py-1.5 text-sm"
                  placeholder={`Left ${idx + 1}`}
                  value={matchingLeft[idx] ?? ""}
                  onChange={(e) => {
                    const next = [...matchingLeft];
                    next[idx] = e.target.value;
                    setMatchingAndSync(next, matchingRight);
                  }}
                />
                <input
                  className="rounded-lg border border-[#d8e2f5] px-2 py-1.5 text-sm"
                  placeholder={`Right ${idx + 1}`}
                  value={matchingRight[idx] ?? ""}
                  onChange={(e) => {
                    const next = [...matchingRight];
                    next[idx] = e.target.value;
                    setMatchingAndSync(matchingLeft, next);
                  }}
                />
                <button
                  type="button"
                  className="rounded-lg border border-rose-200 px-2 py-1 text-xs text-rose-700"
                  onClick={() => {
                    const nextLeft = matchingLeft.filter((_, i) => i !== idx);
                    const nextRight = matchingRight.filter((_, i) => i !== idx);
                    setMatchingAndSync(nextLeft, nextRight);
                  }}
                >
                  Remove
                </button>
              </div>
            ))}
            {Math.max(matchingLeft.length, matchingRight.length) === 0 ? (
              <p className="text-xs text-[#6e7b9a]">No rows yet. Click “Add row”.</p>
            ) : null}
          </div>
        </div>
      ) : null}
      {draft.question_type === "filling_the_gaps" ? (
        <div className="mt-2 rounded-lg border border-[#d8e2f5] bg-white p-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold text-[#334164]">Gap blanks</p>
            <button
              type="button"
              className="rounded-lg border border-[#d8e2f5] px-2 py-1 text-xs"
              onClick={() => setGapsAndSync([...gapPrompts, `Blank ${gapPrompts.length + 1}`], [...gapAnswers, ""])}
            >
              + Add blank
            </button>
          </div>
          <div className="space-y-2">
            {gapPrompts.map((prompt, idx) => (
              <div key={`gap-row-${idx}`} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                <input
                  className="rounded-lg border border-[#d8e2f5] px-2 py-1.5 text-sm"
                  placeholder={`Blank ${idx + 1} label`}
                  value={prompt}
                  onChange={(e) => {
                    const nextPrompts = [...gapPrompts];
                    nextPrompts[idx] = e.target.value;
                    setGapsAndSync(nextPrompts, gapAnswers);
                  }}
                />
                <input
                  className="rounded-lg border border-[#d8e2f5] px-2 py-1.5 text-sm"
                  placeholder="e.g. deer, antlers"
                  value={gapAnswers[idx] ?? ""}
                  onChange={(e) => {
                    const nextAnswers = [...gapAnswers];
                    nextAnswers[idx] = e.target.value;
                    setGapsAndSync(gapPrompts, nextAnswers);
                  }}
                />
                <button
                  type="button"
                  className="rounded-lg border border-rose-200 px-2 py-1 text-xs text-rose-700"
                  onClick={() => {
                    const nextPrompts = gapPrompts.filter((_, i) => i !== idx);
                    const nextAnswers = gapAnswers.filter((_, i) => i !== idx);
                    setGapsAndSync(nextPrompts, nextAnswers);
                  }}
                >
                  Remove
                </button>
              </div>
            ))}
            {gapPrompts.length === 0 ? <p className="text-xs text-[#6e7b9a]">No blanks yet. Click “Add blank”.</p> : null}
          </div>
          <p className="mt-2 text-[11px] text-[#6e7b9a]">
            For multiple accepted answers on one blank, separate with commas — e.g.{" "}
            <span className="font-medium text-[#334164]">deer, antlers</span> (student may type either).
          </p>
        </div>
      ) : null}
      <p className="mt-2 text-xs text-[#6e7b9a]">
        {draft.question_type === "mcq"
          ? "MCQ options are managed from the option list above."
          : draft.question_type === "matching"
            ? "Matching options are managed from the row editor above."
            : draft.question_type === "filling_the_gaps"
              ? "Gap blanks and answers are managed from the row editor above."
              : "No JSON needed for this question type."}
      </p>
      <div className="mt-2 grid gap-2 md:grid-cols-2">
        <div className="text-xs text-[#6e7b9a]">
          Correct answer
          {draft.question_type === "true_false_not_given" ? (
            <div className="mt-1 flex flex-wrap gap-2">
              {TFNG_CHOICES.map((opt) => {
                const active = draft.correct_answer === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      active ? "border-[#1f2d57] bg-[#1f2d57] text-white" : "border-[#d8e2f5] bg-white text-[#334164]"
                    }`}
                    onClick={() => setDraft((d) => ({ ...d, correct_answer: opt }))}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          ) : draft.question_type === "mcq" ? (
            <select
              className="mt-1 w-full rounded-lg border border-[#d8e2f5] px-2 py-1.5 text-sm"
              value={draft.correct_answer}
              onChange={(e) => setDraft((d) => ({ ...d, correct_answer: e.target.value }))}
            >
              {mcqOptions
                .map((x) => x.trim())
                .filter(Boolean)
                .map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
            </select>
          ) : draft.question_type === "filling_the_gaps" ? (
            <input
              className="mt-1 w-full rounded-lg border border-[#d8e2f5] px-2 py-1.5 text-sm bg-[#f8fafc] text-[#6e7b9a]"
              value="Auto-generated from blanks above"
              readOnly
            />
          ) : (
            <input
              className="mt-1 w-full rounded-lg border border-[#d8e2f5] px-2 py-1.5 text-sm"
              value={draft.correct_answer}
              onChange={(e) => setDraft((d) => ({ ...d, correct_answer: e.target.value }))}
            />
          )}
        </div>
        <label className="text-xs text-[#6e7b9a]">
          Explanation (optional)
          <input
            className="mt-1 w-full rounded-lg border border-[#d8e2f5] px-2 py-1.5 text-sm"
            value={draft.explanation}
            onChange={(e) => setDraft((d) => ({ ...d, explanation: e.target.value }))}
          />
        </label>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={questionSaving}
          className="cursor-pointer rounded-full border border-[#1f2d57] bg-[#1f2d57] px-4 py-1.5 text-sm font-semibold !text-white disabled:opacity-60"
          onClick={() => void handleSaveQuestion()}
        >
          {questionSaving ? "Saving…" : "Save question"}
        </button>
        {draft.question_type === "filling_the_gaps" && onAfterSaveAddGapQuestion ? (
          <button
            type="button"
            disabled={questionSaving}
            className="cursor-pointer rounded-full border border-[#bcd0f8] bg-[#f6f9ff] px-4 py-1.5 text-sm font-medium text-[#1f2d57] disabled:opacity-60"
            onClick={() => void handleSaveThenAddAnotherGap()}
          >
            {questionSaving ? "Saving…" : "Save & add another gap question"}
          </button>
        ) : null}
        <span className="text-xs text-[#6e7b9a]">Click save after any question change.</span>
      </div>
      {questionFeedback ? (
        <p
          className={`mt-2 rounded-lg px-3 py-2 text-sm ${
            questionFeedback.ok
              ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border border-rose-200 bg-rose-50 text-rose-900"
          }`}
          role="status"
        >
          {questionFeedback.text}
        </p>
      ) : null}
    </div>
  );
}

export default function AdminReadingDbManager(props: Props) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[200px] items-center justify-center rounded-2xl border border-[#dce5f5] bg-white p-8 text-sm text-[#6e7b9a]">
          Loading builder…
        </div>
      }
    >
      <AdminReadingDbManagerInner {...props} />
    </Suspense>
  );
}
