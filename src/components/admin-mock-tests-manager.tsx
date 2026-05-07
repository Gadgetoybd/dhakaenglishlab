"use client";

import { useEffect, useMemo, useState } from "react";
import type {
  MockTestAttempt,
  MockTestDefinition,
  MockTestQuestion,
  MockTestQuestionGroup,
  MockTestQuestionStage,
  MockTestQuestionType,
  MockTestSection,
  MockTestSectionType,
} from "@/lib/types";

type Props = {
  initialTests: MockTestDefinition[];
};

type NewTestForm = {
  title: string;
  description: string;
  duration: string;
  published: boolean;
};

const QUESTION_TYPES: { value: MockTestQuestionType; label: string }[] = [
  { value: "true_false_not_given", label: "True / False / Not Given" },
  { value: "yes_no_not_given", label: "Yes / No / Not Given" },
  { value: "mcq_single", label: "Multiple Choice (single)" },
  { value: "mcq_multi", label: "Multiple Choice (multi-select)" },
  { value: "gap_fill", label: "Gap Fill (blanks in sentence/note)" },
  { value: "paragraph_matching", label: "Paragraph Matching (A-G)" },
  { value: "matching_people", label: "Matching with People (A-E)" },
  { value: "matching_headings", label: "Matching Headings" },
  { value: "short_text", label: "Short Answer (free text)" },
  { value: "mcq", label: "Legacy MCQ" },
];

function newId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function blankQuestion(type: MockTestQuestionType, number?: number): MockTestQuestion {
  const base: MockTestQuestion = {
    id: newId("q"),
    prompt: "",
    type,
    marks: 1,
    correctAnswer: "",
    number,
  };
  if (type === "mcq" || type === "mcq_single" || type === "mcq_multi") {
    return { ...base, options: ["", "", "", ""] };
  }
  return base;
}

function blankStage(
  type: MockTestQuestionType,
  startNumber: number,
  label = "Stage 1"
): MockTestQuestionStage {
  return {
    id: newId("stage"),
    title: "",
    label,
    questions: [blankQuestion(type, startNumber)],
  };
}

function blankGroup(type: MockTestQuestionType): MockTestQuestionGroup {
  const initialStage = blankStage(type, 1, "Stage 1");
  return {
    id: newId("g"),
    type,
    title: "",
    instructions: defaultInstructions(type),
    sharedOptions: type === "matching_people" || type === "matching_headings" ? ["", ""] : undefined,
    numberRange: { from: 1, to: 1 },
    stages: [initialStage],
    questions: [...initialStage.questions],
  };
}

/**
 * Ensures every group has at least one stage. Legacy groups (with only a flat
 * `questions[]`) get their questions migrated into a single auto-created stage.
 */
function ensureGroupStages(group: MockTestQuestionGroup): MockTestQuestionGroup {
  if (group.stages && group.stages.length > 0) return group;
  const startNumber = group.numberRange?.from || 1;
  const sourceQuestions =
    group.questions && group.questions.length > 0
      ? group.questions
      : [blankQuestion(group.type, startNumber)];
  return {
    ...group,
    stages: [
      {
        id: newId("stage"),
        title: "",
        label: "Stage 1",
        questions: sourceQuestions,
      },
    ],
    questions: sourceQuestions,
  };
}

/**
 * Renumbers all questions in the group sequentially across stages, starting
 * from `numberRange.from || 1`. Also keeps `numberRange.to` and the legacy
 * `questions[]` mirror in sync. Stage labels matching `Stage N` are auto-renumbered.
 */
function renumberGroupQuestions(group: MockTestQuestionGroup): MockTestQuestionGroup {
  const startNumber = group.numberRange?.from || 1;
  const stages = group.stages || [];
  let runningNumber = startNumber;
  const renumberedStages = stages.map((stage, idx) => {
    const isAutoLabel = !stage.label || /^Stage\s+\d+$/i.test(stage.label);
    const label = isAutoLabel ? `Stage ${idx + 1}` : stage.label;
    const questions = stage.questions.map((q) => {
      const next = { ...q, number: runningNumber };
      runningNumber += 1;
      return next;
    });
    return { ...stage, label, questions };
  });
  const totalQuestions = renumberedStages.reduce((sum, s) => sum + s.questions.length, 0);
  return {
    ...group,
    stages: renumberedStages,
    numberRange: {
      from: startNumber,
      to: startNumber + Math.max(0, totalQuestions - 1),
    },
    questions: renumberedStages.flatMap((s) => s.questions),
  };
}

/**
 * Ensures stages are present in every question group of a test (used so
 * downstream code/UI can rely on stages even for legacy data).
 */
function ensureStagesInTest(test: MockTestDefinition): MockTestDefinition {
  return {
    ...test,
    sections: test.sections.map((section) => ({
      ...section,
      questionGroups: (section.questionGroups || []).map((group) => ensureGroupStages(group)),
    })),
  };
}

function defaultInstructions(type: MockTestQuestionType) {
  switch (type) {
    case "gap_fill":
      return "Complete the notes/sentences below. Choose ONE WORD ONLY from the passage for each answer.";
    case "true_false_not_given":
      return "Do the following statements agree with the information given in Reading Passage?\nWrite TRUE if the statement agrees with the information, FALSE if it contradicts, NOT GIVEN if there is no information.";
    case "yes_no_not_given":
      return "Do the following statements agree with the views of the writer?\nWrite YES, NO, or NOT GIVEN.";
    case "paragraph_matching":
      return "Reading Passage has paragraphs A–G. Which paragraph contains the following information? Write the correct letter.";
    case "matching_people":
      return "Look at the following statements and the list of people below. Match each statement with the correct person. Write the correct letter A–E.";
    case "matching_headings":
      return "The Reading Passage has paragraphs. Choose the correct heading for each paragraph from the list of headings below.";
    case "mcq_single":
      return "Choose the correct answer.";
    case "mcq_multi":
      return "Choose TWO answers.";
    default:
      return "";
  }
}

export default function AdminMockTestsManager({ initialTests }: Props) {
  const [tests, setTests] = useState<MockTestDefinition[]>(initialTests);
  const [attempts, setAttempts] = useState<MockTestAttempt[]>([]);
  const [editingTestId, setEditingTestId] = useState<string | null>(null);
  const [reviewingAttemptId, setReviewingAttemptId] = useState<string | null>(null);
  const [reviewScore, setReviewScore] = useState("0");
  const [reviewBand, setReviewBand] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [status, setStatus] = useState("");
  const [savingTestId, setSavingTestId] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<{ kind: "success" | "error"; message: string } | null>(null);
  const [form, setForm] = useState<NewTestForm>({
    title: "",
    description: "",
    duration: "60",
    published: false,
  });

  const stats = useMemo(() => {
    const submitted = attempts.filter((item) => item.status !== "in_progress").length;
    const pendingReview = attempts.filter((item) =>
      item.sectionResults?.some((section) => section.reviewStatus === "pending_review")
    ).length;
    return {
      totalTests: tests.length,
      publishedTests: tests.filter((item) => item.isPublished).length,
      attempts: attempts.length,
      submitted,
      pendingReview,
    };
  }, [tests, attempts]);

  const editingTest = useMemo(() => {
    const found = tests.find((item) => item.id === editingTestId) || null;
    return found ? ensureStagesInTest(found) : null;
  }, [tests, editingTestId]);

  const pendingReviews = useMemo(
    () =>
      attempts
        .filter((attempt) =>
          (attempt.sectionResults || []).some((section) => section.reviewStatus === "pending_review")
        )
        .slice(0, 20),
    [attempts]
  );

  const loadAttempts = async () => {
    try {
      const res = await fetch("/api/mock-tests/attempts");
      const data = (await res.json()) as { ok: boolean; attempts?: MockTestAttempt[]; error?: string };
      if (!res.ok || !data.ok || !data.attempts) throw new Error(data.error || "Failed to load attempts.");
      setAttempts(data.attempts);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Failed to load attempts.");
    }
  };

  useEffect(() => {
    void loadAttempts();
  }, []);

  const onCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatus("Creating mock test...");
    try {
      const res = await fetch("/api/mock-tests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          test: {
            title: form.title.trim(),
            description: form.description.trim(),
            totalDurationMinutes: Number(form.duration) || 60,
            isPublished: form.published,
            sections: [],
          },
        }),
      });
      const data = (await res.json()) as { ok: boolean; test?: MockTestDefinition; error?: string };
      if (!res.ok || !data.ok || !data.test) throw new Error(data.error || "Failed to create test.");
      setTests((prev) => [data.test!, ...prev]);
      setForm({ title: "", description: "", duration: "60", published: false });
      setStatus("Mock test created.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Failed to create test.");
    }
  };

  const togglePublished = async (test: MockTestDefinition) => {
    const nextPublished = !test.isPublished;
    setStatus(nextPublished ? "Publishing test..." : "Unpublishing test...");
    setSaveFeedback(null);
    try {
      // Send the FULL current test (with the toggled flag) so a subsequent
      // "Save Builder Changes" click does not roll the flag back. This avoids
      // the race where local edit state still has isPublished=false.
      const payload: MockTestDefinition = { ...test, isPublished: nextPublished };
      const res = await fetch(`/api/mock-tests/${encodeURIComponent(test.id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ test: payload }),
      });
      const raw = await res.text();
      let data: { ok?: boolean; test?: MockTestDefinition; error?: string } = {};
      try {
        data = raw ? (JSON.parse(raw) as typeof data) : {};
      } catch {
        // non-JSON response
      }
      if (!res.ok || !data.ok || !data.test) {
        throw new Error(data.error || `Failed to update (HTTP ${res.status}).`);
      }
      setTests((prev) => prev.map((item) => (item.id === data.test!.id ? data.test! : item)));
      const message = nextPublished ? "Test published — visible to students." : "Test unpublished.";
      setStatus(message);
      setSaveFeedback({ kind: "success", message });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to update.";
      setStatus(message);
      setSaveFeedback({ kind: "error", message });
    }
  };

  const onDelete = async (test: MockTestDefinition) => {
    if (!window.confirm(`Delete "${test.title}"?`)) return;
    setStatus("Deleting mock test...");
    try {
      const res = await fetch(`/api/mock-tests/${encodeURIComponent(test.id)}`, { method: "DELETE" });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || "Failed to delete.");
      setTests((prev) => prev.filter((item) => item.id !== test.id));
      setStatus("Deleted.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Failed to delete.");
    }
  };

  const saveEditedTest = async (next: MockTestDefinition) => {
    setStatus("Saving test updates...");
    setSavingTestId(next.id);
    setSaveFeedback(null);
    try {
      const res = await fetch(`/api/mock-tests/${encodeURIComponent(next.id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ test: next }),
      });
      const raw = await res.text();
      let data: { ok?: boolean; test?: MockTestDefinition; error?: string } = {};
      try {
        data = raw ? (JSON.parse(raw) as typeof data) : {};
      } catch {
        // non-JSON response
      }
      if (!res.ok || !data.ok || !data.test) {
        throw new Error(data.error || `Save failed (HTTP ${res.status}).`);
      }
      setTests((prev) => prev.map((item) => (item.id === data.test!.id ? data.test! : item)));
      const stamp = new Date().toLocaleTimeString();
      const message = `Saved at ${stamp}`;
      setStatus(message);
      setSaveFeedback({ kind: "success", message });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to save test.";
      setStatus(message);
      setSaveFeedback({ kind: "error", message });
    } finally {
      setSavingTestId(null);
    }
  };

  const updateEditingTest = (updater: (current: MockTestDefinition) => MockTestDefinition) => {
    setTests((prev) =>
      prev.map((item) => {
        if (item.id !== editingTestId) return item;
        // Normalize legacy data so updaters always see groups with stages.
        return updater(ensureStagesInTest(item));
      })
    );
  };

  const updateSection = (sectionId: string, updater: (section: MockTestSection) => MockTestSection) => {
    updateEditingTest((current) => ({
      ...current,
      sections: current.sections.map((section) => (section.id === sectionId ? updater(section) : section)),
    }));
  };

  const updateGroup = (
    sectionId: string,
    groupId: string,
    updater: (group: MockTestQuestionGroup) => MockTestQuestionGroup
  ) => {
    updateSection(sectionId, (section) => ({
      ...section,
      questionGroups: (section.questionGroups || []).map((group) =>
        group.id === groupId ? updater(group) : group
      ),
    }));
  };

  const renumberPartLabels = (sections: MockTestSection[]): MockTestSection[] => {
    return sections.map((section, index) => {
      const partNumber = index + 1;
      const expectedLabel = `Part ${partNumber}`;
      // Only auto-rename if the user hasn't customised the label.
      const isAutoLabel =
        !section.partLabel || /^(Stage|Part)\s+\d+$/i.test(section.partLabel);
      return isAutoLabel ? { ...section, partLabel: expectedLabel } : section;
    });
  };

  const addPart = () => {
    if (!editingTest) return;
    const partNumber = editingTest.sections.length + 1;
    const newSection: MockTestSection = {
      id: newId("section"),
      type: "reading",
      title: `Reading Passage ${partNumber}`,
      partLabel: `Part ${partNumber}`,
      durationMinutes: 20,
      passageTitle: "",
      passage: "",
      questions: [],
      questionGroups: [],
      instructions: "",
    };
    updateEditingTest((current) => ({
      ...current,
      sections: renumberPartLabels([...current.sections, newSection]),
    }));
  };

  const removeSection = (sectionId: string) => {
    if (!window.confirm("Remove this part?")) return;
    updateEditingTest((current) => ({
      ...current,
      sections: renumberPartLabels(current.sections.filter((section) => section.id !== sectionId)),
    }));
  };

  const movePart = (sectionId: string, direction: "up" | "down") => {
    updateEditingTest((current) => {
      const idx = current.sections.findIndex((section) => section.id === sectionId);
      if (idx < 0) return current;
      const swapWith = direction === "up" ? idx - 1 : idx + 1;
      if (swapWith < 0 || swapWith >= current.sections.length) return current;
      const next = [...current.sections];
      [next[idx], next[swapWith]] = [next[swapWith], next[idx]];
      return { ...current, sections: renumberPartLabels(next) };
    });
  };

  const addGroup = (sectionId: string, type: MockTestQuestionType) => {
    updateSection(sectionId, (section) => ({
      ...section,
      questionGroups: [...(section.questionGroups || []), blankGroup(type)],
    }));
  };

  const removeGroup = (sectionId: string, groupId: string) => {
    if (!window.confirm("Remove this question group?")) return;
    updateSection(sectionId, (section) => ({
      ...section,
      questionGroups: (section.questionGroups || []).filter((group) => group.id !== groupId),
    }));
  };

  const addStageToGroup = (sectionId: string, groupId: string) => {
    updateGroup(sectionId, groupId, (group) => {
      const stages = group.stages || [];
      const totalSoFar = stages.reduce((sum, s) => sum + s.questions.length, 0);
      const startNumber = (group.numberRange?.from || 1) + totalSoFar;
      const newStage = blankStage(group.type, startNumber, `Stage ${stages.length + 1}`);
      return renumberGroupQuestions({
        ...group,
        stages: [...stages, newStage],
      });
    });
  };

  const removeStageFromGroup = (sectionId: string, groupId: string, stageId: string) => {
    if (!window.confirm("Remove this stage? All questions inside it will be lost.")) return;
    updateGroup(sectionId, groupId, (group) => {
      const stages = (group.stages || []).filter((stage) => stage.id !== stageId);
      return renumberGroupQuestions({ ...group, stages });
    });
  };

  const moveStageInGroup = (
    sectionId: string,
    groupId: string,
    stageId: string,
    direction: "up" | "down"
  ) => {
    updateGroup(sectionId, groupId, (group) => {
      const stages = group.stages || [];
      const idx = stages.findIndex((s) => s.id === stageId);
      if (idx < 0) return group;
      const swapWith = direction === "up" ? idx - 1 : idx + 1;
      if (swapWith < 0 || swapWith >= stages.length) return group;
      const next = [...stages];
      [next[idx], next[swapWith]] = [next[swapWith], next[idx]];
      return renumberGroupQuestions({ ...group, stages: next });
    });
  };

  const updateStage = (
    sectionId: string,
    groupId: string,
    stageId: string,
    updater: (stage: MockTestQuestionStage) => MockTestQuestionStage
  ) => {
    updateGroup(sectionId, groupId, (group) => {
      const stages = (group.stages || []).map((stage) =>
        stage.id === stageId ? updater(stage) : stage
      );
      // Skip renumber if only stage meta (label/title) changed: questions list unchanged.
      const renumberNeeded = stages.some(
        (stage, i) =>
          stage.questions.length !== ((group.stages || [])[i]?.questions.length ?? -1)
      );
      const next = { ...group, stages };
      return renumberNeeded ? renumberGroupQuestions(next) : next;
    });
  };

  const addQuestionToStage = (
    sectionId: string,
    groupId: string,
    stageId: string,
    count = 1
  ) => {
    updateGroup(sectionId, groupId, (group) => {
      const stages = group.stages || [];
      const idx = stages.findIndex((s) => s.id === stageId);
      if (idx < 0) return group;
      // Use the highest existing question number across all stages as the base.
      const allQuestions = stages.flatMap((s) => s.questions);
      const lastNumber =
        allQuestions.reduce((max, q) => Math.max(max, q.number || 0), 0) ||
        (group.numberRange?.from || 1) - 1;
      const newQuestions: MockTestQuestion[] = [];
      for (let i = 1; i <= count; i += 1) {
        newQuestions.push(blankQuestion(group.type, lastNumber + i));
      }
      const targetStage = stages[idx];
      const nextStages = stages.map((stage, i) =>
        i === idx ? { ...targetStage, questions: [...targetStage.questions, ...newQuestions] } : stage
      );
      return renumberGroupQuestions({ ...group, stages: nextStages });
    });
  };

  const removeQuestionFromStage = (
    sectionId: string,
    groupId: string,
    stageId: string,
    questionId: string
  ) => {
    updateGroup(sectionId, groupId, (group) => {
      const stages = (group.stages || []).map((stage) =>
        stage.id === stageId
          ? { ...stage, questions: stage.questions.filter((q) => q.id !== questionId) }
          : stage
      );
      return renumberGroupQuestions({ ...group, stages });
    });
  };

  const updateQuestion = (
    sectionId: string,
    groupId: string,
    stageId: string,
    questionId: string,
    updater: (question: MockTestQuestion) => MockTestQuestion
  ) => {
    updateGroup(sectionId, groupId, (group) => {
      const stages = (group.stages || []).map((stage) =>
        stage.id === stageId
          ? {
              ...stage,
              questions: stage.questions.map((question) =>
                question.id === questionId ? updater(question) : question
              ),
            }
          : stage
      );
      // Pure update: keep flat questions[] mirror in sync without renumbering.
      const flat = stages.flatMap((s) => s.questions);
      return { ...group, stages, questions: flat };
    });
  };

  const reviewSection = async (attemptId: string, sectionId: string) => {
    setStatus("Saving manual review...");
    try {
      const res = await fetch(`/api/mock-tests/attempts/${encodeURIComponent(attemptId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          review: {
            sectionId,
            reviewedScore: Number(reviewScore) || 0,
            reviewedBand: reviewBand ? Number(reviewBand) : undefined,
            reviewNote: reviewNote.trim(),
            reviewedBy: "Admin",
          },
        }),
      });
      const data = (await res.json()) as { ok: boolean; attempt?: MockTestAttempt; error?: string };
      if (!res.ok || !data.ok || !data.attempt) throw new Error(data.error || "Failed to save review.");
      setAttempts((prev) => prev.map((item) => (item.id === data.attempt!.id ? data.attempt! : item)));
      setStatus("Manual review saved.");
      setReviewingAttemptId(null);
      setReviewScore("0");
      setReviewBand("");
      setReviewNote("");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Failed to save review.");
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <section className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
        <p className="text-xs uppercase tracking-[0.12em] text-[#6e7b9a]">Admin</p>
        <h1 className="text-2xl font-bold text-[#1f2d57]">Mock Tests Manager</h1>
        <p className="mt-2 text-sm text-[#5f739b]">{status || "Manage mock tests and monitor attempts."}</p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Total tests" value={stats.totalTests} />
        <StatCard label="Published" value={stats.publishedTests} />
        <StatCard label="Attempts" value={stats.attempts} />
        <StatCard label="Submitted" value={stats.submitted} />
        <StatCard label="Pending review" value={stats.pendingReview} />
      </section>

      <section className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-[#1f2d57]">Create Mock Test</h2>
        <form className="mt-3 grid gap-3 md:grid-cols-2" onSubmit={onCreate}>
          <input
            className="rounded-xl border border-[#d8e2f5] px-3 py-2"
            placeholder="Test title (e.g. Cambridge IELTS 20 Test 4 Reading)"
            value={form.title}
            onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
            required
          />
          <input
            className="rounded-xl border border-[#d8e2f5] px-3 py-2"
            placeholder="Duration (minutes, e.g. 60 for IELTS Reading)"
            value={form.duration}
            onChange={(event) => setForm((prev) => ({ ...prev, duration: event.target.value }))}
            type="number"
            min="10"
          />
          <textarea
            className="rounded-xl border border-[#d8e2f5] px-3 py-2 md:col-span-2"
            placeholder="Description"
            value={form.description}
            onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(event) => setForm((prev) => ({ ...prev, published: event.target.checked }))}
            />
            Publish immediately
          </label>
          <div className="md:col-span-2">
            <button className="rounded-full bg-[#1f2d57] px-4 py-2 text-sm font-semibold text-white" type="submit">
              Create
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#1f2d57]">Existing Mock Tests</h2>
          <div className="flex gap-2">
            <button
              type="button"
              className="rounded-full border border-[#d8e2f5] px-3 py-1 text-sm"
              onClick={() => void loadAttempts()}
            >
              Refresh Analytics
            </button>
            <a
              href="/api/mock-tests/attempts/export"
              className="rounded-full border border-[#d8e2f5] px-3 py-1 text-sm"
            >
              Export CSV
            </a>
          </div>
        </div>
        <div className="space-y-2">
          {tests.map((test) => (
            <article key={test.id} className="rounded-xl border border-[#e2eaf8] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium text-[#1f2d57]">{test.title}</p>
                  <p className="text-sm text-[#5f739b]">
                    {test.sections.length} sections · {test.totalDurationMinutes} min · {test.slug}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void togglePublished(test)}
                    className="rounded-full border border-[#d8e2f5] px-3 py-1 text-xs"
                  >
                    {test.isPublished ? "Unpublish" : "Publish"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingTestId(test.id)}
                    className="rounded-full border border-[#d8e2f5] px-3 py-1 text-xs"
                  >
                    Edit Builder
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDelete(test)}
                    className="rounded-full border border-[#f1c3c3] bg-[#fff6f6] px-3 py-1 text-xs text-[#9b2f2f]"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {editingTest ? (
        <section className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
          {/* Sticky save bar so users always see save status while editing */}
          <div className="sticky top-2 z-10 -mx-5 mb-3 border-b border-[#dce5f5] bg-white/95 px-5 py-2 backdrop-blur">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-[#1f2d57]">Editing: {editingTest.title}</h2>
                <span
                  className={`rounded-full px-3 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
                    editingTest.isPublished
                      ? "bg-[#e2f7ec] text-[#1f7a4d]"
                      : "bg-[#fdecec] text-[#9b2f2f]"
                  }`}
                >
                  {editingTest.isPublished ? "Published" : "Draft"}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {saveFeedback ? (
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      saveFeedback.kind === "success"
                        ? "bg-[#e2f7ec] text-[#1f7a4d]"
                        : "bg-[#fdecec] text-[#9b2f2f]"
                    }`}
                  >
                    {saveFeedback.kind === "success" ? "✓ " : "✕ "}
                    {saveFeedback.message}
                  </span>
                ) : null}
                <button
                  type="button"
                  className="rounded-full border border-[#1f2d57] bg-white px-3 py-1 text-sm font-bold text-[#1f2d57] hover:bg-[#eef2fd]"
                  onClick={addPart}
                  disabled={savingTestId === editingTest.id}
                >
                  + Add Part
                </button>
                <button
                  type="button"
                  className={`rounded-full px-4 py-1.5 text-sm font-bold shadow-sm disabled:opacity-60 ${
                    editingTest.isPublished
                      ? "border border-[#d8e2f5] bg-white text-[#334164] hover:bg-[#f3f6fc]"
                      : "bg-[#1f7a4d] text-white hover:bg-[#176039]"
                  }`}
                  onClick={() => void togglePublished(editingTest)}
                  disabled={savingTestId === editingTest.id}
                >
                  {editingTest.isPublished ? "Unpublish" : "Publish"}
                </button>
                <button
                  type="button"
                  className="rounded-full bg-[#1f2d57] px-4 py-1.5 text-sm font-bold text-white shadow-sm hover:bg-[#192549] disabled:opacity-60"
                  onClick={() => void saveEditedTest(editingTest)}
                  disabled={savingTestId === editingTest.id}
                >
                  {savingTestId === editingTest.id ? "Saving..." : "Save Changes"}
                </button>
                <button
                  type="button"
                  className="rounded-full border border-[#d8e2f5] px-3 py-1 text-sm"
                  onClick={() => setEditingTestId(null)}
                  disabled={savingTestId === editingTest.id}
                >
                  Close
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {editingTest.sections.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-[#c9d4ee] bg-[#fbfcff] p-8 text-center">
                <p className="text-sm font-semibold text-[#1f2d57]">
                  এই Test-এ এখনো কোনো Part নেই।
                </p>
                <p className="mt-1 text-xs text-[#5f739b]">
                  শুরু করতে নিচের button-এ ক্লিক করুন। প্রতিটা Part = একটা Reading Passage + Questions।
                </p>
                <button
                  type="button"
                  onClick={addPart}
                  className="mt-4 rounded-full bg-[#1f2d57] px-5 py-2 text-sm font-bold text-white hover:bg-[#192549]"
                >
                  + Add Part 1
                </button>
              </div>
            ) : null}
            {editingTest.sections.map((section, index) => (
              <SectionEditor
                key={section.id}
                section={section}
                partNumber={index + 1}
                isFirst={index === 0}
                isLast={index === editingTest.sections.length - 1}
                onChange={(updater) => updateSection(section.id, updater)}
                onRemove={() => removeSection(section.id)}
                onMoveUp={() => movePart(section.id, "up")}
                onMoveDown={() => movePart(section.id, "down")}
                onAddGroup={(type) => addGroup(section.id, type)}
                onRemoveGroup={(groupId) => removeGroup(section.id, groupId)}
                onUpdateGroup={(groupId, updater) => updateGroup(section.id, groupId, updater)}
                onAddStage={(groupId) => addStageToGroup(section.id, groupId)}
                onRemoveStage={(groupId, stageId) =>
                  removeStageFromGroup(section.id, groupId, stageId)
                }
                onMoveStage={(groupId, stageId, direction) =>
                  moveStageInGroup(section.id, groupId, stageId, direction)
                }
                onUpdateStage={(groupId, stageId, updater) =>
                  updateStage(section.id, groupId, stageId, updater)
                }
                onAddQuestion={(groupId, stageId, count) =>
                  addQuestionToStage(section.id, groupId, stageId, count)
                }
                onRemoveQuestion={(groupId, stageId, questionId) =>
                  removeQuestionFromStage(section.id, groupId, stageId, questionId)
                }
                onUpdateQuestion={(groupId, stageId, questionId, updater) =>
                  updateQuestion(section.id, groupId, stageId, questionId, updater)
                }
              />
            ))}
            {editingTest.sections.length > 0 ? (
              <button
                type="button"
                onClick={addPart}
                className="w-full rounded-2xl border-2 border-dashed border-[#c9d4ee] bg-[#fbfcff] p-4 text-sm font-bold text-[#1f2d57] hover:bg-[#eef2fd]"
              >
                + Add Part {editingTest.sections.length + 1}
              </button>
            ) : null}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
            {saveFeedback ? (
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  saveFeedback.kind === "success"
                    ? "bg-[#e2f7ec] text-[#1f7a4d]"
                    : "bg-[#fdecec] text-[#9b2f2f]"
                }`}
              >
                {saveFeedback.kind === "success" ? "✓ " : "✕ "}
                {saveFeedback.message}
              </span>
            ) : null}
            <button
              type="button"
              className="rounded-full bg-[#1f2d57] px-5 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#192549] disabled:opacity-60"
              onClick={() => void saveEditedTest(editingTest)}
              disabled={savingTestId === editingTest.id}
            >
              {savingTestId === editingTest.id ? "Saving..." : "Save Builder Changes"}
            </button>
          </div>
        </section>
      ) : null}

      <section className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-[#1f2d57]">Writing/Speaking Manual Review</h2>
        <div className="mt-3 space-y-2">
          {pendingReviews.length === 0 ? (
            <p className="text-sm text-[#6e7b9a]">No pending manual reviews.</p>
          ) : (
            pendingReviews.map((attempt) => (
              <article key={attempt.id} className="rounded-xl border border-[#e2eaf8] p-3">
                <p className="font-medium text-[#1f2d57]">
                  Attempt {attempt.id} · Test {attempt.testId}
                </p>
                <p className="text-xs text-[#5f739b]">Student #{attempt.studentId}</p>
                <div className="mt-2 space-y-2">
                  {(attempt.sectionResults || [])
                    .filter((section) => section.reviewStatus === "pending_review")
                    .map((section) => (
                      <div key={section.sectionId} className="rounded-lg border border-[#ecf1fb] p-2">
                        <p className="text-sm capitalize text-[#1f2d57]">{section.sectionType} review</p>
                        {reviewingAttemptId === `${attempt.id}:${section.sectionId}` ? (
                          <div className="mt-2 grid gap-2 md:grid-cols-3">
                            <input
                              className="rounded-lg border border-[#d8e2f5] px-2 py-1 text-sm"
                              type="number"
                              min="0"
                              value={reviewScore}
                              onChange={(event) => setReviewScore(event.target.value)}
                              placeholder="Score"
                            />
                            <input
                              className="rounded-lg border border-[#d8e2f5] px-2 py-1 text-sm"
                              type="number"
                              min="0"
                              max="9"
                              step="0.5"
                              value={reviewBand}
                              onChange={(event) => setReviewBand(event.target.value)}
                              placeholder="Band (optional)"
                            />
                            <input
                              className="rounded-lg border border-[#d8e2f5] px-2 py-1 text-sm md:col-span-2"
                              value={reviewNote}
                              onChange={(event) => setReviewNote(event.target.value)}
                              placeholder="Review note"
                            />
                            <div className="flex gap-2">
                              <button
                                type="button"
                                className="rounded-full bg-[#1f2d57] px-3 py-1 text-xs text-white"
                                onClick={() => void reviewSection(attempt.id, section.sectionId)}
                              >
                                Save Review
                              </button>
                              <button
                                type="button"
                                className="rounded-full border border-[#d8e2f5] px-3 py-1 text-xs"
                                onClick={() => {
                                  setReviewingAttemptId(null);
                                  setReviewScore("0");
                                  setReviewBand("");
                                  setReviewNote("");
                                }}
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="mt-1 rounded-full border border-[#d8e2f5] px-3 py-1 text-xs"
                            onClick={() => setReviewingAttemptId(`${attempt.id}:${section.sectionId}`)}
                          >
                            Review Now
                          </button>
                        )}
                      </div>
                    ))}
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <article className="rounded-xl border border-[#dce5f5] bg-white p-4 shadow-sm">
      <p className="text-xs text-[#6e7b9a]">{label}</p>
      <p className="text-xl font-bold text-[#1f2d57]">{value}</p>
    </article>
  );
}

function SectionEditor({
  section,
  partNumber,
  isFirst,
  isLast,
  onChange,
  onRemove,
  onMoveUp,
  onMoveDown,
  onAddGroup,
  onRemoveGroup,
  onUpdateGroup,
  onAddStage,
  onRemoveStage,
  onMoveStage,
  onUpdateStage,
  onAddQuestion,
  onRemoveQuestion,
  onUpdateQuestion,
}: {
  section: MockTestSection;
  partNumber: number;
  isFirst: boolean;
  isLast: boolean;
  onChange: (updater: (section: MockTestSection) => MockTestSection) => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onAddGroup: (type: MockTestQuestionType) => void;
  onRemoveGroup: (groupId: string) => void;
  onUpdateGroup: (groupId: string, updater: (group: MockTestQuestionGroup) => MockTestQuestionGroup) => void;
  onAddStage: (groupId: string) => void;
  onRemoveStage: (groupId: string, stageId: string) => void;
  onMoveStage: (groupId: string, stageId: string, direction: "up" | "down") => void;
  onUpdateStage: (
    groupId: string,
    stageId: string,
    updater: (stage: MockTestQuestionStage) => MockTestQuestionStage
  ) => void;
  onAddQuestion: (groupId: string, stageId: string, count?: number) => void;
  onRemoveQuestion: (groupId: string, stageId: string, questionId: string) => void;
  onUpdateQuestion: (
    groupId: string,
    stageId: string,
    questionId: string,
    updater: (question: MockTestQuestion) => MockTestQuestion
  ) => void;
}) {
  const [pendingType, setPendingType] = useState<MockTestQuestionType>("true_false_not_given");
  const groupCount = section.questionGroups?.length || 0;
  const totalQuestionCount = (section.questionGroups || []).reduce(
    (sum, g) =>
      sum +
      ((g.stages && g.stages.length > 0
        ? g.stages.reduce((acc, st) => acc + st.questions.length, 0)
        : g.questions.length) || 0),
    0
  );
  return (
    <article className="rounded-2xl border-2 border-[#1f2d57] bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dce5f5] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#1f2d57] text-sm font-bold text-white">
            {partNumber}
          </span>
          <div>
            <h3 className="text-base font-bold text-[#1f2d57]">
              {section.partLabel || `Part ${partNumber}`}
            </h3>
            <p className="text-xs text-[#5f739b]">
              {section.type} · {groupCount} {groupCount === 1 ? "group" : "groups"} ·{" "}
              {totalQuestionCount} {totalQuestionCount === 1 ? "question" : "questions"}
            </p>
          </div>
        </div>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={onMoveUp}
            disabled={isFirst}
            className="rounded-full border border-[#d8e2f5] bg-white px-2 py-1 text-xs text-[#334164] hover:bg-[#f3f6fc] disabled:opacity-40"
            title="Move part up"
          >
            ↑
          </button>
          <button
            type="button"
            onClick={onMoveDown}
            disabled={isLast}
            className="rounded-full border border-[#d8e2f5] bg-white px-2 py-1 text-xs text-[#334164] hover:bg-[#f3f6fc] disabled:opacity-40"
            title="Move part down"
          >
            ↓
          </button>
          <button
            type="button"
            onClick={onRemove}
            className="rounded-full border border-[#f1c3c3] bg-[#fff6f6] px-3 py-1 text-xs text-[#9b2f2f]"
          >
            Remove Part
          </button>
        </div>
      </div>

      <div className="mt-3 grid gap-2 md:grid-cols-2">
        <label className="text-xs font-semibold text-[#5f739b]">
          Part Title (shown to students)
          <input
            className="mt-1 w-full rounded-lg border border-[#d8e2f5] px-2 py-1 text-sm"
            value={section.title}
            onChange={(event) => onChange((current) => ({ ...current, title: event.target.value }))}
            placeholder="e.g. Reading Passage 1"
          />
        </label>
        <label className="text-xs font-semibold text-[#5f739b]">
          Part Label (short, for tabs)
          <input
            className="mt-1 w-full rounded-lg border border-[#d8e2f5] px-2 py-1 text-sm"
            value={section.partLabel || ""}
            onChange={(event) => onChange((current) => ({ ...current, partLabel: event.target.value }))}
            placeholder={`Part ${partNumber}`}
          />
        </label>
        <label className="text-xs font-semibold text-[#5f739b]">
          Part Type
          <select
            className="mt-1 w-full rounded-lg border border-[#d8e2f5] px-2 py-1 text-sm"
            value={section.type}
            onChange={(event) =>
              onChange((current) => ({
                ...current,
                type: event.target.value as MockTestSectionType,
              }))
            }
          >
            <option value="reading">reading</option>
            <option value="listening">listening</option>
            <option value="writing">writing</option>
            <option value="speaking">speaking</option>
          </select>
        </label>
        <label className="text-xs text-[#5f739b]">
          Duration (minutes)
          <input
            type="number"
            min="5"
            className="mt-1 w-full rounded-lg border border-[#d8e2f5] px-2 py-1 text-sm"
            value={section.durationMinutes}
            onChange={(event) =>
              onChange((current) => ({ ...current, durationMinutes: Number(event.target.value) || 20 }))
            }
          />
        </label>
        <label className="text-xs text-[#5f739b]">
          Passage Title (e.g. &quot;Georgia O&apos;Keeffe&quot;)
          <input
            className="mt-1 w-full rounded-lg border border-[#d8e2f5] px-2 py-1 text-sm"
            value={section.passageTitle || ""}
            onChange={(event) => onChange((current) => ({ ...current, passageTitle: event.target.value }))}
          />
        </label>
        <label className="text-xs text-[#5f739b]">
          Passage Subtitle (italic, optional)
          <input
            className="mt-1 w-full rounded-lg border border-[#d8e2f5] px-2 py-1 text-sm"
            value={section.passageSubtitle || ""}
            onChange={(event) => onChange((current) => ({ ...current, passageSubtitle: event.target.value }))}
          />
        </label>
      </div>

      <label className="mt-2 block text-xs text-[#5f739b]">
        Reading Passage (paste full passage text; for paragraph-matching items prefix paragraphs with **A.** etc.)
        <textarea
          className="mt-1 min-h-40 w-full rounded-lg border border-[#d8e2f5] px-2 py-1 text-sm font-mono"
          value={section.passage || ""}
          onChange={(event) => onChange((current) => ({ ...current, passage: event.target.value }))}
        />
      </label>

      <div className="mt-3 space-y-3">
        {(section.questionGroups || []).length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-[#c9d4ee] bg-[#f8fbff] p-4 text-center">
            <p className="text-xs text-[#5f739b]">
              এই Part-এ এখনো কোনো Question Group নেই। নিচের select থেকে question type বেছে নিন।
            </p>
          </div>
        ) : null}
        {(section.questionGroups || []).map((group, groupIdx) => (
          <GroupEditor
            key={group.id}
            group={group}
            groupNumber={groupIdx + 1}
            onUpdate={(updater) => onUpdateGroup(group.id, updater)}
            onRemove={() => onRemoveGroup(group.id)}
            onAddStage={() => onAddStage(group.id)}
            onRemoveStage={(stageId) => onRemoveStage(group.id, stageId)}
            onMoveStage={(stageId, direction) => onMoveStage(group.id, stageId, direction)}
            onUpdateStage={(stageId, updater) => onUpdateStage(group.id, stageId, updater)}
            onAddQuestion={(stageId, count) => onAddQuestion(group.id, stageId, count)}
            onRemoveQuestion={(stageId, questionId) => onRemoveQuestion(group.id, stageId, questionId)}
            onUpdateQuestion={(stageId, questionId, updater) =>
              onUpdateQuestion(group.id, stageId, questionId, updater)
            }
          />
        ))}
        {section.questionGroups && section.questionGroups.length === 0 && section.questions.length > 0 ? (
          <p className="rounded-lg border border-[#d8e2f5] bg-white p-3 text-xs text-[#5f739b]">
            This part has {section.questions.length} legacy question(s). Add a new question group below to use the
            IELTS-style editor; legacy questions will continue to work for the student.
          </p>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border-2 border-dashed border-[#c9d4ee] bg-[#fbfcff] p-3">
        <span className="text-xs font-bold text-[#1f2d57]">
          + Add Question Group {((section.questionGroups || []).length) + 1}:
        </span>
        <select
          className="rounded-lg border border-[#d8e2f5] bg-white px-2 py-1 text-xs"
          value={pendingType}
          onChange={(event) => setPendingType(event.target.value as MockTestQuestionType)}
        >
          {QUESTION_TYPES.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => onAddGroup(pendingType)}
          className="rounded-full bg-[#1f2d57] px-3 py-1 text-xs font-bold text-white hover:bg-[#192549]"
        >
          + Add Question Group
        </button>
      </div>
    </article>
  );
}

function GroupEditor({
  group,
  groupNumber,
  onUpdate,
  onRemove,
  onAddStage,
  onRemoveStage,
  onMoveStage,
  onUpdateStage,
  onAddQuestion,
  onRemoveQuestion,
  onUpdateQuestion,
}: {
  group: MockTestQuestionGroup;
  groupNumber: number;
  onUpdate: (updater: (group: MockTestQuestionGroup) => MockTestQuestionGroup) => void;
  onRemove: () => void;
  onAddStage: () => void;
  onRemoveStage: (stageId: string) => void;
  onMoveStage: (stageId: string, direction: "up" | "down") => void;
  onUpdateStage: (
    stageId: string,
    updater: (stage: MockTestQuestionStage) => MockTestQuestionStage
  ) => void;
  onAddQuestion: (stageId: string, count?: number) => void;
  onRemoveQuestion: (stageId: string, questionId: string) => void;
  onUpdateQuestion: (
    stageId: string,
    questionId: string,
    updater: (question: MockTestQuestion) => MockTestQuestion
  ) => void;
}) {
  const usesSharedOptions = group.type === "matching_people" || group.type === "matching_headings";
  const stages = group.stages || [];
  const totalQuestionCount = stages.reduce((sum, s) => sum + s.questions.length, 0);

  return (
    <div className="rounded-xl border-2 border-[#cdd9f1] bg-white p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dce5f5] pb-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#3453a8] text-xs font-bold text-white">
            {groupNumber}
          </span>
          <div>
            <h4 className="text-sm font-bold text-[#1f2d57]">
              Question Group {groupNumber}
              <span className="ml-2 text-xs font-normal text-[#5f739b]">
                — {QUESTION_TYPES.find((t) => t.value === group.type)?.label || group.type}
              </span>
            </h4>
            <p className="text-[11px] text-[#5f739b]">
              {stages.length} {stages.length === 1 ? "stage" : "stages"} · {totalQuestionCount}{" "}
              {totalQuestionCount === 1 ? "question" : "questions"}
              {group.numberRange ? ` · Q${group.numberRange.from}–${group.numberRange.to}` : ""}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onRemove}
            className="rounded-full border border-[#f1c3c3] bg-[#fff6f6] px-3 py-1 text-xs text-[#9b2f2f]"
          >
            Remove Group
          </button>
        </div>
      </div>

      <div className="mt-2 grid gap-2 md:grid-cols-3">
        <label className="text-xs text-[#5f739b]">
          Group Title (optional)
          <input
            className="mt-1 w-full rounded-lg border border-[#d8e2f5] px-2 py-1 text-sm"
            value={group.title || ""}
            onChange={(event) => onUpdate((g) => ({ ...g, title: event.target.value }))}
          />
        </label>
        <label className="text-xs text-[#5f739b]">
          From #
          <input
            type="number"
            className="mt-1 w-full rounded-lg border border-[#d8e2f5] px-2 py-1 text-sm"
            value={group.numberRange?.from || ""}
            onChange={(event) =>
              onUpdate((g) => ({
                ...g,
                numberRange: {
                  from: Number(event.target.value) || 1,
                  to: g.numberRange?.to || Number(event.target.value) || 1,
                },
              }))
            }
          />
        </label>
        <label className="text-xs text-[#5f739b]">
          To #
          <input
            type="number"
            className="mt-1 w-full rounded-lg border border-[#d8e2f5] px-2 py-1 text-sm"
            value={group.numberRange?.to || ""}
            onChange={(event) =>
              onUpdate((g) => ({
                ...g,
                numberRange: {
                  from: g.numberRange?.from || 1,
                  to: Number(event.target.value) || 1,
                },
              }))
            }
          />
        </label>
      </div>

      <label className="mt-2 block text-xs text-[#5f739b]">
        Instructions
        <textarea
          className="mt-1 min-h-16 w-full rounded-lg border border-[#d8e2f5] px-2 py-1 text-sm"
          value={group.instructions || ""}
          onChange={(event) => onUpdate((g) => ({ ...g, instructions: event.target.value }))}
        />
      </label>

      <label className="mt-2 block text-xs text-[#5f739b]">
        Items Heading (e.g. &quot;The Life and Work of Georgia O&apos;Keeffe&quot;)
        <input
          className="mt-1 w-full rounded-lg border border-[#d8e2f5] px-2 py-1 text-sm"
          value={group.itemsHeading || ""}
          onChange={(event) => onUpdate((g) => ({ ...g, itemsHeading: event.target.value }))}
        />
      </label>

      {usesSharedOptions ? (
        <div className="mt-2">
          <p className="text-xs font-semibold text-[#5f739b]">
            {group.type === "matching_people" ? "List of People" : "List of Headings"} (one per line, in order A/B/C... or i/ii/iii...)
          </p>
          <textarea
            className="mt-1 min-h-24 w-full rounded-lg border border-[#d8e2f5] px-2 py-1 text-sm"
            value={(group.sharedOptions || []).join("\n")}
            onChange={(event) =>
              onUpdate((g) => ({
                ...g,
                sharedOptions: event.target.value
                  .split("\n")
                  .map((line) => line.trim())
                  .filter(Boolean),
              }))
            }
          />
        </div>
      ) : null}

      <div className="mt-4 space-y-3">
        {stages.length === 0 ? (
          <div className="rounded-lg border-2 border-dashed border-[#cdd9f1] bg-[#f6f9ff] p-3 text-center text-xs text-[#5f739b]">
            এই Group-এ এখনো কোনো Stage নেই। নিচের button-এ ক্লিক করে Stage 1 যোগ করুন।
          </div>
        ) : null}
        {stages.map((stage, stageIdx) => (
          <StageEditor
            key={stage.id}
            stage={stage}
            stageNumber={stageIdx + 1}
            isFirst={stageIdx === 0}
            isLast={stageIdx === stages.length - 1}
            canRemove={stages.length > 1}
            groupType={group.type}
            sharedOptions={group.sharedOptions || []}
            onUpdate={(updater) => onUpdateStage(stage.id, updater)}
            onRemove={() => onRemoveStage(stage.id)}
            onMoveUp={() => onMoveStage(stage.id, "up")}
            onMoveDown={() => onMoveStage(stage.id, "down")}
            onAddQuestion={(count) => onAddQuestion(stage.id, count)}
            onRemoveQuestion={(questionId) => onRemoveQuestion(stage.id, questionId)}
            onUpdateQuestion={(questionId, updater) => onUpdateQuestion(stage.id, questionId, updater)}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={onAddStage}
        className="mt-3 w-full rounded-xl border-2 border-dashed border-[#3453a8] bg-[#f6f9ff] p-2 text-xs font-bold text-[#1f2d57] hover:bg-[#eef2fd]"
      >
        + Add Stage {stages.length + 1}
      </button>
    </div>
  );
}

function StageEditor({
  stage,
  stageNumber,
  isFirst,
  isLast,
  canRemove,
  groupType,
  sharedOptions,
  onUpdate,
  onRemove,
  onMoveUp,
  onMoveDown,
  onAddQuestion,
  onRemoveQuestion,
  onUpdateQuestion,
}: {
  stage: MockTestQuestionStage;
  stageNumber: number;
  isFirst: boolean;
  isLast: boolean;
  canRemove: boolean;
  groupType: MockTestQuestionType;
  sharedOptions: string[];
  onUpdate: (updater: (stage: MockTestQuestionStage) => MockTestQuestionStage) => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onAddQuestion: (count?: number) => void;
  onRemoveQuestion: (questionId: string) => void;
  onUpdateQuestion: (questionId: string, updater: (question: MockTestQuestion) => MockTestQuestion) => void;
}) {
  const stageLabel = stage.label || `Stage ${stageNumber}`;
  return (
    <div className="rounded-xl border border-[#bccaeb] bg-[#f7f9ff] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dce5f5] pb-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#3453a8] text-[11px] font-bold text-white">
            {stageNumber}
          </span>
          <div>
            <h5 className="text-sm font-bold text-[#1f2d57]">
              {stageLabel}
              {stage.title ? (
                <span className="ml-1 text-xs font-normal text-[#5f739b]">— {stage.title}</span>
              ) : null}
            </h5>
            <p className="text-[11px] text-[#5f739b]">
              {stage.questions.length} {stage.questions.length === 1 ? "question" : "questions"}
            </p>
          </div>
        </div>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={onMoveUp}
            disabled={isFirst}
            className="rounded-full border border-[#d8e2f5] bg-white px-2 py-1 text-xs text-[#334164] hover:bg-[#f3f6fc] disabled:opacity-40"
            title="Move stage up"
          >
            ↑
          </button>
          <button
            type="button"
            onClick={onMoveDown}
            disabled={isLast}
            className="rounded-full border border-[#d8e2f5] bg-white px-2 py-1 text-xs text-[#334164] hover:bg-[#f3f6fc] disabled:opacity-40"
            title="Move stage down"
          >
            ↓
          </button>
          <button
            type="button"
            onClick={onRemove}
            disabled={!canRemove}
            className="rounded-full border border-[#f1c3c3] bg-[#fff6f6] px-3 py-1 text-xs text-[#9b2f2f] disabled:opacity-40"
            title={canRemove ? "Remove stage" : "A group must have at least one stage"}
          >
            Remove Stage
          </button>
        </div>
      </div>

      <div className="mt-2 grid gap-2 md:grid-cols-2">
        <label className="text-xs text-[#5f739b]">
          Stage Label (e.g. &quot;Stage 1&quot;)
          <input
            className="mt-1 w-full rounded-md border border-[#d8e2f5] px-2 py-1 text-sm"
            value={stage.label || ""}
            placeholder={`Stage ${stageNumber}`}
            onChange={(event) => onUpdate((s) => ({ ...s, label: event.target.value }))}
          />
        </label>
        <label className="text-xs text-[#5f739b]">
          Stage Title (optional, shown next to the label)
          <input
            className="mt-1 w-full rounded-md border border-[#d8e2f5] px-2 py-1 text-sm"
            value={stage.title || ""}
            placeholder="e.g. Notes — Page 1"
            onChange={(event) => onUpdate((s) => ({ ...s, title: event.target.value }))}
          />
        </label>
      </div>

      <div className="mt-3 space-y-2">
        {stage.questions.length === 0 ? (
          <p className="rounded-md border border-dashed border-[#d8e2f5] bg-white p-2 text-center text-[11px] text-[#6e7b9a]">
            এই Stage-এ এখনো কোনো question নেই। নিচ থেকে যোগ করুন।
          </p>
        ) : null}
        {stage.questions.map((question, idx) => (
          <QuestionEditor
            key={question.id}
            question={question}
            index={idx}
            groupType={groupType}
            sharedOptions={sharedOptions}
            onChange={(updater) => onUpdateQuestion(question.id, updater)}
            onRemove={() => onRemoveQuestion(question.id)}
          />
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-[#c9d4ee] bg-white p-2">
        <span className="text-xs font-semibold text-[#1f2d57]">Add questions to this stage:</span>
        <button
          type="button"
          onClick={() => onAddQuestion(1)}
          className="rounded-full bg-[#1f2d57] px-3 py-1 text-xs font-bold text-white hover:bg-[#192549]"
        >
          + 1 Question
        </button>
        <button
          type="button"
          onClick={() => onAddQuestion(5)}
          className="rounded-full border border-[#1f2d57] bg-white px-3 py-1 text-xs font-bold text-[#1f2d57] hover:bg-[#eef2fd]"
        >
          + 5 Questions
        </button>
        <button
          type="button"
          onClick={() => onAddQuestion(10)}
          className="rounded-full border border-[#1f2d57] bg-white px-3 py-1 text-xs font-bold text-[#1f2d57] hover:bg-[#eef2fd]"
        >
          + 10 Questions
        </button>
        <button
          type="button"
          onClick={() => {
            const raw = window.prompt("How many questions to add?", "7");
            const n = Math.max(1, Math.min(50, Number(raw) || 0));
            if (n > 0) onAddQuestion(n);
          }}
          className="rounded-full border border-[#d8e2f5] bg-white px-3 py-1 text-xs text-[#334164] hover:bg-[#f3f6fc]"
        >
          + Custom...
        </button>
      </div>
    </div>
  );
}

function QuestionEditor({
  question,
  index,
  groupType,
  sharedOptions,
  onChange,
  onRemove,
}: {
  question: MockTestQuestion;
  index: number;
  groupType: MockTestQuestionType;
  sharedOptions: string[];
  onChange: (updater: (question: MockTestQuestion) => MockTestQuestion) => void;
  onRemove: () => void;
}) {
  return (
    <div className="rounded-lg border border-[#ecf1fb] bg-[#fbfcff] p-2">
      <div className="flex items-start gap-2">
        <span className="mt-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#1f2d57] text-[10px] font-bold text-white">
          {question.number || index + 1}
        </span>
        <div className="flex-1 space-y-2">
          <div className="grid gap-2 md:grid-cols-12">
            <label className="text-xs text-[#5f739b] md:col-span-1">
              #
              <input
                type="number"
                className="mt-1 w-full rounded-md border border-[#d8e2f5] px-2 py-1 text-sm"
                value={question.number || ""}
                onChange={(event) => onChange((q) => ({ ...q, number: Number(event.target.value) || undefined }))}
              />
            </label>
            <label className="text-xs text-[#5f739b] md:col-span-9">
              Prompt {groupType === "gap_fill" ? "(use ___ where the student should fill the blank)" : ""}
              <textarea
                className="mt-1 min-h-12 w-full rounded-md border border-[#d8e2f5] px-2 py-1 text-sm"
                value={question.prompt}
                onChange={(event) => onChange((q) => ({ ...q, prompt: event.target.value }))}
              />
            </label>
            <label className="text-xs text-[#5f739b] md:col-span-2">
              Marks
              <input
                type="number"
                min="0"
                step="0.5"
                className="mt-1 w-full rounded-md border border-[#d8e2f5] px-2 py-1 text-sm"
                value={question.marks}
                onChange={(event) => onChange((q) => ({ ...q, marks: Number(event.target.value) || 0 }))}
              />
            </label>
          </div>

          {groupType === "mcq" || groupType === "mcq_single" || groupType === "mcq_multi" ? (
            <label className="block text-xs text-[#5f739b]">
              Options (one per line)
              <textarea
                className="mt-1 min-h-20 w-full rounded-md border border-[#d8e2f5] px-2 py-1 text-sm"
                value={(question.options || []).join("\n")}
                onChange={(event) =>
                  onChange((q) => ({
                    ...q,
                    options: event.target.value
                      .split("\n")
                      .map((line) => line.trim())
                      .filter(Boolean),
                  }))
                }
              />
            </label>
          ) : null}

          <div className="grid gap-2 md:grid-cols-2">
            <label className="text-xs text-[#5f739b]">
              Correct Answer{" "}
              {groupType === "true_false_not_given"
                ? "(TRUE / FALSE / NOT GIVEN)"
                : groupType === "yes_no_not_given"
                  ? "(YES / NO / NOT GIVEN)"
                  : groupType === "paragraph_matching"
                    ? "(letter, e.g. A, B, C...)"
                    : groupType === "matching_people"
                      ? "(letter, e.g. A, B, C...)"
                      : groupType === "matching_headings"
                        ? "(roman numeral, e.g. i, ii, iii)"
                        : groupType === "mcq_multi"
                          ? "(comma-separated values)"
                          : ""}
              <input
                className="mt-1 w-full rounded-md border border-[#d8e2f5] px-2 py-1 text-sm"
                value={question.correctAnswer || ""}
                onChange={(event) => onChange((q) => ({ ...q, correctAnswer: event.target.value }))}
              />
            </label>
            <label className="text-xs text-[#5f739b]">
              Accepted Alternatives (comma-separated, optional)
              <input
                className="mt-1 w-full rounded-md border border-[#d8e2f5] px-2 py-1 text-sm"
                value={(question.acceptedAnswers || []).join(", ")}
                onChange={(event) =>
                  onChange((q) => ({
                    ...q,
                    acceptedAnswers: event.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  }))
                }
              />
            </label>
          </div>

          {sharedOptions.length > 0 && (groupType === "matching_people" || groupType === "matching_headings") ? (
            <p className="text-[10px] text-[#7c8aab]">
              Shared options ({sharedOptions.length}):{" "}
              {sharedOptions
                .map(
                  (opt, i) =>
                    `${
                      groupType === "matching_headings" ? toRoman(i + 1) : String.fromCharCode(65 + i)
                    } = ${opt}`
                )
                .join(" · ")}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onRemove}
          className="rounded-full border border-[#f1c3c3] bg-[#fff6f6] px-2 py-1 text-[10px] text-[#9b2f2f]"
        >
          Remove
        </button>
      </div>
    </div>
  );
}

function toRoman(n: number) {
  const numerals: Array<[number, string]> = [
    [10, "x"],
    [9, "ix"],
    [5, "v"],
    [4, "iv"],
    [1, "i"],
  ];
  let v = n;
  let s = "";
  for (const [num, glyph] of numerals) {
    while (v >= num) {
      s += glyph;
      v -= num;
    }
  }
  return s;
}
