"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import SiteFooter from "@/components/site-footer";
import SiteHeader from "@/components/site-header";
import { getHeaderLinks } from "@/lib/site-navigation";
import type {
  MockAttemptAnswer,
  MockTestAttempt,
  MockTestDefinition,
  MockTestQuestion,
  MockTestQuestionGroup,
  MockTestSection,
  SiteContent,
} from "@/lib/types";
import { getSectionQuestions } from "@/lib/mock-test-scoring";

type Props = {
  test: MockTestDefinition;
  content: SiteContent;
};

type AnswersMap = Record<string, string>;

function formatRemaining(totalSeconds: number) {
  const safe = Math.max(0, totalSeconds);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/** Returns groups for a section, falling back to an auto group built from legacy `questions[]`. */
function getOrSynthesizeGroups(section: MockTestSection): MockTestQuestionGroup[] {
  if (section.questionGroups && section.questionGroups.length > 0) {
    return section.questionGroups.map((group) => {
      // If a group has stages, mirror the flat questions[] from stages so older
      // helpers that read `group.questions` continue to work.
      if (group.stages && group.stages.length > 0 && (!group.questions || group.questions.length === 0)) {
        return { ...group, questions: group.stages.flatMap((s) => s.questions) };
      }
      return group;
    });
  }
  if (!section.questions || section.questions.length === 0) return [];
  return [
    {
      id: `${section.id}-legacy`,
      type: section.questions[0]?.type || "short_text",
      title: undefined,
      instructions: section.instructions,
      questions: section.questions,
    },
  ];
}

/** Assign sequential question numbers across all sections so the palette works for IELTS-style numbering. */
function buildNumbering(test: MockTestDefinition) {
  const numberByQuestionId = new Map<string, number>();
  let counter = 0;
  for (const section of test.sections) {
    for (const question of getSectionQuestions(section)) {
      counter += 1;
      numberByQuestionId.set(question.id, question.number || counter);
    }
  }
  return numberByQuestionId;
}

/** Convert the ONE-WORD-ONLY style template "...lived in {{q1}} during 1920..." into renderable nodes. */
function renderGapFillPrompt(
  prompt: string,
  questionNumber: number,
  value: string,
  onChange: (value: string) => void
) {
  if (!prompt.includes("___") && !prompt.match(/\{\{[^}]+\}\}/)) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-[#1f2d57]">{questionNumber}.</span>
        <span className="text-sm text-[#334164]">{prompt}</span>
        <input
          type="text"
          className="min-w-32 rounded-md border border-[#c9d4ee] bg-white px-2 py-1 text-sm focus:border-[#1f2d57] focus:outline-none"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Your answer"
        />
      </div>
    );
  }
  const parts = prompt.split(/(___+|\{\{[^}]+\}\})/g);
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-sm leading-7 text-[#334164]">
      <span className="font-semibold text-[#1f2d57]">{questionNumber}.</span>
      {parts.map((segment, index) => {
        if (segment.match(/^_+$/) || segment.match(/^\{\{[^}]+\}\}$/)) {
          return (
            <input
              key={`gap-${index}`}
              type="text"
              className="min-w-28 rounded-md border border-[#c9d4ee] bg-white px-2 py-1 text-sm focus:border-[#1f2d57] focus:outline-none"
              value={value}
              onChange={(event) => onChange(event.target.value)}
            />
          );
        }
        return <span key={`text-${index}`}>{segment}</span>;
      })}
    </div>
  );
}

function QuestionTrueFalseNotGiven({
  question,
  questionNumber,
  value,
  onChange,
  variant,
}: {
  question: MockTestQuestion;
  questionNumber: number;
  value: string;
  onChange: (value: string) => void;
  variant: "tfng" | "ynng";
}) {
  const options =
    variant === "ynng" ? ["YES", "NO", "NOT GIVEN"] : ["TRUE", "FALSE", "NOT GIVEN"];
  return (
    <div className="rounded-xl border border-[#e2eaf8] bg-white p-3">
      <p className="text-sm text-[#334164]">
        <span className="mr-2 font-semibold text-[#1f2d57]">{questionNumber}.</span>
        {question.prompt}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((option) => {
          const checked = value === option;
          return (
            <label
              key={option}
              className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                checked
                  ? "border-[#1f2d57] bg-[#1f2d57] text-white"
                  : "border-[#d8e2f5] bg-white text-[#334164] hover:bg-[#f3f6fc]"
              }`}
            >
              <input
                type="radio"
                className="sr-only"
                name={question.id}
                value={option}
                checked={checked}
                onChange={(event) => onChange(event.target.value)}
              />
              {option}
            </label>
          );
        })}
      </div>
    </div>
  );
}

function QuestionMcq({
  question,
  questionNumber,
  value,
  onChange,
  multi,
}: {
  question: MockTestQuestion;
  questionNumber: number;
  value: string;
  onChange: (value: string) => void;
  multi: boolean;
}) {
  const options = question.options || [];
  const selected = multi ? new Set(value ? value.split(",") : []) : null;
  return (
    <div className="rounded-xl border border-[#e2eaf8] bg-white p-3">
      <p className="text-sm text-[#334164]">
        <span className="mr-2 font-semibold text-[#1f2d57]">{questionNumber}.</span>
        {question.prompt}
      </p>
      <div className="mt-2 grid gap-2">
        {options.map((option, index) => {
          const isChecked = multi ? selected!.has(option) : value === option;
          const letter = String.fromCharCode(65 + index);
          return (
            <label
              key={option}
              className={`flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                isChecked
                  ? "border-[#1f2d57] bg-[#eef2fd] text-[#1f2d57]"
                  : "border-[#e2eaf8] bg-white text-[#334164] hover:bg-[#f8fbff]"
              }`}
            >
              <input
                type={multi ? "checkbox" : "radio"}
                className="mt-1"
                name={question.id}
                value={option}
                checked={isChecked}
                onChange={(event) => {
                  if (multi) {
                    const next = new Set(selected!);
                    if (event.target.checked) next.add(option);
                    else next.delete(option);
                    onChange(Array.from(next).join(","));
                  } else {
                    onChange(event.target.value);
                  }
                }}
              />
              <span>
                <span className="mr-1 font-semibold">{letter}.</span>
                {option}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

function QuestionMatchingLetter({
  question,
  questionNumber,
  value,
  onChange,
  options,
  optionPrefix,
}: {
  question: MockTestQuestion;
  questionNumber: number;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  optionPrefix: "letter" | "label";
}) {
  return (
    <div className="rounded-xl border border-[#e2eaf8] bg-white p-3">
      <p className="text-sm text-[#334164]">
        <span className="mr-2 font-semibold text-[#1f2d57]">{questionNumber}.</span>
        {question.prompt}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((option, index) => {
          const letter = optionPrefix === "letter" ? String.fromCharCode(65 + index) : option;
          const checked = value === letter;
          return (
            <label
              key={`${letter}-${index}`}
              className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-semibold transition ${
                checked
                  ? "border-[#1f2d57] bg-[#1f2d57] text-white"
                  : "border-[#d8e2f5] bg-white text-[#334164] hover:bg-[#f3f6fc]"
              }`}
            >
              <input
                type="radio"
                className="sr-only"
                name={question.id}
                value={letter}
                checked={checked}
                onChange={(event) => onChange(event.target.value)}
              />
              {letter}
            </label>
          );
        })}
      </div>
    </div>
  );
}

function QuestionGroupHeader({ group }: { group: MockTestQuestionGroup }) {
  const range = group.numberRange
    ? `Questions ${group.numberRange.from}–${group.numberRange.to}`
    : group.title || "Questions";
  return (
    <header className="mb-3 rounded-xl bg-[#f3f6fc] p-3">
      <p className="text-sm font-bold text-[#1f2d57]">{range}</p>
      {group.instructions ? (
        <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-[#52608a]">{group.instructions}</p>
      ) : null}
      {group.itemsHeading ? (
        <p className="mt-2 text-sm font-semibold text-[#1f2d57]">{group.itemsHeading}</p>
      ) : null}
      {group.sharedOptions && group.sharedOptions.length > 0 && group.type === "matching_people" ? (
        <ul className="mt-2 space-y-1 rounded-lg border border-[#dce5f5] bg-white p-2 text-xs text-[#334164]">
          {group.sharedOptions.map((option, index) => (
            <li key={`${option}-${index}`}>
              <span className="mr-2 font-semibold text-[#1f2d57]">{String.fromCharCode(65 + index)}.</span>
              {option}
            </li>
          ))}
        </ul>
      ) : null}
      {group.sharedOptions && group.sharedOptions.length > 0 && group.type === "matching_headings" ? (
        <ol className="mt-2 space-y-1 rounded-lg border border-[#dce5f5] bg-white p-2 text-xs text-[#334164]">
          {group.sharedOptions.map((option, index) => (
            <li key={`${option}-${index}`}>
              <span className="mr-2 font-semibold text-[#1f2d57]">{romanNumeral(index + 1)}.</span>
              {option}
            </li>
          ))}
        </ol>
      ) : null}
    </header>
  );
}

function romanNumeral(n: number) {
  const numerals: Array<[number, string]> = [
    [10, "x"],
    [9, "ix"],
    [5, "v"],
    [4, "iv"],
    [1, "i"],
  ];
  let value = n;
  let result = "";
  for (const [num, glyph] of numerals) {
    while (value >= num) {
      result += glyph;
      value -= num;
    }
  }
  return result;
}

function QuestionRenderer({
  question,
  questionNumber,
  group,
  value,
  onChange,
}: {
  question: MockTestQuestion;
  questionNumber: number;
  group: MockTestQuestionGroup;
  value: string;
  onChange: (value: string) => void;
}) {
  const t = question.type;
  if (t === "true_false_not_given") {
    return (
      <QuestionTrueFalseNotGiven
        question={question}
        questionNumber={questionNumber}
        value={value}
        onChange={onChange}
        variant="tfng"
      />
    );
  }
  if (t === "yes_no_not_given") {
    return (
      <QuestionTrueFalseNotGiven
        question={question}
        questionNumber={questionNumber}
        value={value}
        onChange={onChange}
        variant="ynng"
      />
    );
  }
  if (t === "mcq" || t === "mcq_single") {
    return (
      <QuestionMcq
        question={question}
        questionNumber={questionNumber}
        value={value}
        onChange={onChange}
        multi={false}
      />
    );
  }
  if (t === "mcq_multi") {
    return (
      <QuestionMcq
        question={question}
        questionNumber={questionNumber}
        value={value}
        onChange={onChange}
        multi
      />
    );
  }
  if (t === "paragraph_matching") {
    const options =
      group.sharedOptions && group.sharedOptions.length > 0
        ? group.sharedOptions
        : ["A", "B", "C", "D", "E", "F", "G"];
    return (
      <QuestionMatchingLetter
        question={question}
        questionNumber={questionNumber}
        value={value}
        onChange={onChange}
        options={options}
        optionPrefix="label"
      />
    );
  }
  if (t === "matching_people") {
    const options = group.sharedOptions || question.options || [];
    return (
      <QuestionMatchingLetter
        question={question}
        questionNumber={questionNumber}
        value={value}
        onChange={onChange}
        options={options}
        optionPrefix="letter"
      />
    );
  }
  if (t === "matching_headings") {
    const options = group.sharedOptions || question.options || [];
    return (
      <div className="rounded-xl border border-[#e2eaf8] bg-white p-3">
        <p className="text-sm text-[#334164]">
          <span className="mr-2 font-semibold text-[#1f2d57]">{questionNumber}.</span>
          {question.prompt}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {options.map((_, index) => {
            const numeral = romanNumeral(index + 1);
            const checked = value === numeral;
            return (
              <label
                key={`heading-${index}`}
                className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-semibold transition ${
                  checked
                    ? "border-[#1f2d57] bg-[#1f2d57] text-white"
                    : "border-[#d8e2f5] bg-white text-[#334164] hover:bg-[#f3f6fc]"
                }`}
              >
                <input
                  type="radio"
                  className="sr-only"
                  name={question.id}
                  value={numeral}
                  checked={checked}
                  onChange={(event) => onChange(event.target.value)}
                />
                {numeral}
              </label>
            );
          })}
        </div>
      </div>
    );
  }
  // gap_fill or short_text -> blanks within prompt
  if (t === "gap_fill") {
    return (
      <div className="rounded-xl border border-[#e2eaf8] bg-white p-3">
        {renderGapFillPrompt(question.prompt, questionNumber, value, onChange)}
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-[#e2eaf8] bg-white p-3">
      <p className="text-sm text-[#334164]">
        <span className="mr-2 font-semibold text-[#1f2d57]">{questionNumber}.</span>
        {question.prompt}
      </p>
      <textarea
        className="mt-2 min-h-20 w-full rounded-lg border border-[#d8e2f5] px-3 py-2 text-sm focus:border-[#1f2d57] focus:outline-none"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Write your answer..."
      />
    </div>
  );
}

export default function MockTestAttemptClient({ test, content }: Props) {
  const isReadingOnlyTest = test.sections.every((section) => section.type === "reading");
  const router = useRouter();
  const [attempt, setAttempt] = useState<MockTestAttempt | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("Starting attempt...");
  const [answers, setAnswers] = useState<AnswersMap>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const submittingRef = useRef(false);
  const [activeSectionId, setActiveSectionId] = useState<string>(test.sections[0]?.id || "");
  const [fontScale, setFontScale] = useState(1);
  const [focusMode, setFocusMode] = useState(false);
  const [confirmingSubmit, setConfirmingSubmit] = useState(false);
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("del-theme") === "dark";
  });

  useEffect(() => {
    document.body.classList.toggle("dark", isDark);
  }, [isDark]);
  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    document.body.classList.toggle("dark", nextDark);
    localStorage.setItem("del-theme", nextDark ? "dark" : "light");
  };
  const mapQuickLinkHref = (href: string) => (href.startsWith("#") ? `/${href}` : href);
  const onStudentLogout = async () => {
    await fetch("/api/student/logout", { method: "POST" });
    window.location.href = "/";
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch(`/api/mock-tests/${encodeURIComponent(test.id)}/start`, { method: "POST" });
        const data = (await res.json()) as { ok: boolean; attempt?: MockTestAttempt; error?: string };
        if (!res.ok || !data.ok || !data.attempt) throw new Error(data.error || "Failed to start attempt.");
        if (!mounted) return;
        setAttempt(data.attempt);
        const initialAnswers: AnswersMap = {};
        for (const item of data.attempt.answers || []) initialAnswers[item.questionId] = item.value;
        setAnswers(initialAnswers);
        setStatus("Attempt started.");
      } catch (error) {
        setStatus(error instanceof Error ? error.message : "Failed to start attempt.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [test.id]);

  const remainingSeconds = useMemo(() => {
    if (!attempt) return 0;
    const diff = Math.floor((new Date(attempt.expiresAt).getTime() - Date.now()) / 1000);
    return Math.max(0, diff);
  }, [attempt]);

  const [tick, setTick] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setTick((prev) => prev + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const liveRemaining = useMemo(() => {
    if (!attempt) return 0;
    const diff = Math.floor((new Date(attempt.expiresAt).getTime() - Date.now()) / 1000);
    return Math.max(0, diff);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, tick]);

  const numberByQuestionId = useMemo(() => buildNumbering(test), [test]);

  const submitAttempt = async (autoSubmit: boolean) => {
    if (!attempt || submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setStatus(autoSubmit ? "Time ended. Submitting automatically..." : "Submitting your answers...");
    setSubmitMessage(autoSubmit ? "Auto submitting..." : "Submitting...");
    try {
      const payloadAnswers: MockAttemptAnswer[] = Object.entries(answers).map(([questionId, value]) => ({
        questionId,
        value,
      }));
      const res = await fetch(`/api/mock-tests/attempts/${encodeURIComponent(attempt.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ answers: payloadAnswers, finalize: true, autoSubmit }),
      });
      const raw = await res.text();
      let data: { ok?: boolean; attempt?: MockTestAttempt; error?: string } = {};
      try {
        data = raw ? (JSON.parse(raw) as typeof data) : {};
      } catch {
        // non-json server error
      }
      if (!res.ok || !data.ok || !data.attempt?.id) {
        throw new Error(data.error || `Failed to submit attempt (HTTP ${res.status}).`);
      }
      const resultUrl = `/mock-tests/attempt/${encodeURIComponent(data.attempt.id)}/result`;
      setSubmitMessage("Submitted. Redirecting to result...");
      router.push(resultUrl);
      router.refresh();
      window.setTimeout(() => {
        if (window.location.pathname !== resultUrl) {
          window.location.href = resultUrl;
        }
      }, 800);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Submission failed.";
      setStatus(message);
      setSubmitMessage(message);
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (!attempt) return;
    if (liveRemaining > 0) return;
    void submitAttempt(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, liveRemaining]);

  useEffect(() => {
    if (!attempt || isSubmitting) return;
    const saveTimer = window.setInterval(async () => {
      try {
        const payloadAnswers: MockAttemptAnswer[] = Object.entries(answers).map(([questionId, value]) => ({
          questionId,
          value,
        }));
        await fetch(`/api/mock-tests/attempts/${encodeURIComponent(attempt.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers: payloadAnswers }),
        });
      } catch {
        // autosave failure should not block test progress
      }
    }, 10000);
    return () => window.clearInterval(saveTimer);
  }, [attempt, answers, isSubmitting]);

  const scrollToQuestion = (questionId: string, sectionId: string) => {
    setActiveSectionId(sectionId);
    window.requestAnimationFrame(() => {
      const el = document.getElementById(`q-${questionId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        const card = el.querySelector("input,textarea,button");
        if (card instanceof HTMLElement) card.focus();
      }
    });
  };

  if (loading) {
    return <div className="p-6 text-sm text-[#51658f]">{status}</div>;
  }

  if (!attempt) {
    return (
      <div className="p-6">
        <p className="text-sm text-[#9b2f2f]">{status || "Could not start mock test."}</p>
      </div>
    );
  }

  const sections = test.sections;
  const activeSection = sections.find((section) => section.id === activeSectionId) || sections[0];
  const totalQuestionsCount = sections.reduce((acc, section) => acc + getSectionQuestions(section).length, 0);
  const answeredCount = Object.values(answers).filter((value) => value && value.trim() !== "").length;

  return (
    <>
      {!focusMode ? (
        <SiteHeader
          logoHref="/"
          links={getHeaderLinks({ includeReading: true, studentLoggedIn: true })}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          onStudentLogout={onStudentLogout}
        />
      ) : null}

      <div className={`min-h-screen bg-[#eef2f9] ${focusMode ? "pt-0" : ""}`}>
        {/* Sticky top bar with title, timer, controls */}
        <div className="sticky top-0 z-30 border-b border-[#dce5f5] bg-white/95 px-3 py-2 shadow-sm backdrop-blur md:px-6">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-xs uppercase tracking-[0.12em] text-[#6e7b9a]">
                {isReadingOnlyTest ? "Reading Test" : "Mock Test"} ·{" "}
                {activeSection?.partLabel || activeSection?.title || "Part"}: {activeSection?.title}
              </p>
              <h1 className="truncate text-base font-bold text-[#1f2d57] md:text-lg">{test.title}</h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 rounded-lg border border-[#dce5f5] bg-white px-2 py-1 text-xs text-[#334164]">
                <button
                  type="button"
                  onClick={() => setFontScale((prev) => Math.max(0.8, prev - 0.1))}
                  className="px-1 font-bold"
                  aria-label="Decrease font size"
                >
                  A-
                </button>
                <span className="px-1">{Math.round(fontScale * 100)}%</span>
                <button
                  type="button"
                  onClick={() => setFontScale((prev) => Math.min(1.5, prev + 0.1))}
                  className="px-1 font-bold"
                  aria-label="Increase font size"
                >
                  A+
                </button>
              </div>
              <button
                type="button"
                onClick={() => setFocusMode((prev) => !prev)}
                className="rounded-lg border border-[#dce5f5] bg-white px-3 py-1 text-xs font-semibold text-[#334164] hover:bg-[#f3f6fc]"
              >
                {focusMode ? "Exit Focus" : "Focus Mode"}
              </button>
              <div className="rounded-lg border border-[#d8e2f5] bg-[#f8fbff] px-3 py-1.5 text-sm font-bold tabular-nums text-[#1f2d57]">
                {formatRemaining(liveRemaining || remainingSeconds)}
              </div>
            </div>
          </div>
          {/* Section/Part Tabs (Part 1 / Part 2 / Part 3) */}
          {sections.length > 1 ? (
            <div className="mx-auto mt-2 flex max-w-7xl gap-2 overflow-x-auto">
              {sections.map((section, index) => {
                const isActive = section.id === activeSectionId;
                const partLabel = section.partLabel || `Part ${index + 1}`;
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => setActiveSectionId(section.id)}
                    className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                      isActive
                        ? "border-[#1f2d57] bg-[#1f2d57] text-white"
                        : "border-[#d8e2f5] bg-white text-[#334164] hover:bg-[#f3f6fc]"
                    }`}
                  >
                    <span>{partLabel}</span>
                    <span className="hidden md:inline opacity-70">{section.title}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        <div className="mx-auto max-w-7xl px-3 py-4 md:px-6 md:py-6">
          {activeSection ? (
            <SectionPanel
              section={activeSection}
              answers={answers}
              setAnswers={setAnswers}
              fontScale={fontScale}
              numberByQuestionId={numberByQuestionId}
            />
          ) : (
            <p className="text-sm text-[#5f739b]">No section to render.</p>
          )}
        </div>

        {/* Bottom palette + submit */}
        <div className="sticky bottom-0 z-20 border-t border-[#dce5f5] bg-white/95 px-3 py-2 backdrop-blur md:px-6">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3">
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <p className="text-xs font-semibold text-[#1f2d57]">
                Answered: {answeredCount}/{totalQuestionsCount}
              </p>
              <div className="flex flex-wrap gap-1">
                {sections.map((section) =>
                  getSectionQuestions(section).map((question) => {
                    const number = numberByQuestionId.get(question.id) || 0;
                    const filled = Boolean(answers[question.id] && answers[question.id].trim() !== "");
                    const isCurrentSection = section.id === activeSectionId;
                    return (
                      <button
                        key={question.id}
                        type="button"
                        onClick={() => scrollToQuestion(question.id, section.id)}
                        className={`h-7 w-7 rounded-md border text-[11px] font-semibold transition ${
                          filled
                            ? "border-[#1f2d57] bg-[#1f2d57] text-white"
                            : isCurrentSection
                              ? "border-[#1f2d57] bg-white text-[#1f2d57]"
                              : "border-[#d8e2f5] bg-white text-[#5f739b] hover:bg-[#f3f6fc]"
                        }`}
                        title={`Question ${number}`}
                      >
                        {number}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {submitMessage ? <p className="text-xs text-[#5f739b]">{submitMessage}</p> : null}
              <button
                type="button"
                onClick={() => setConfirmingSubmit(true)}
                disabled={isSubmitting}
                className="rounded-full bg-[#1f2d57] px-5 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#192549] disabled:opacity-70"
              >
                {isSubmitting ? "Submitting..." : "Submit"}
              </button>
            </div>
          </div>
        </div>

        {confirmingSubmit ? (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
              <h3 className="text-lg font-bold text-[#1f2d57]">Submit your test?</h3>
              <p className="mt-2 text-sm text-[#5f739b]">
                আপনি এখন পর্যন্ত {answeredCount}/{totalQuestionsCount} টি প্রশ্নের উত্তর দিয়েছেন।
                Submit করলে আর পরিবর্তন করা যাবে না।
              </p>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmingSubmit(false)}
                  className="rounded-full border border-[#d8e2f5] bg-white px-4 py-2 text-sm font-medium text-[#334164]"
                >
                  Continue Test
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmingSubmit(false);
                    void submitAttempt(false);
                  }}
                  className="rounded-full bg-[#1f2d57] px-4 py-2 text-sm font-bold text-white"
                >
                  Submit Now
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {!focusMode ? (
        <SiteFooter
          footer={content.footer}
          whatsappNumber={content.branding.whatsappNumber}
          mapQuickLinkHref={mapQuickLinkHref}
        />
      ) : null}
    </>
  );
}

function SectionPanel({
  section,
  answers,
  setAnswers,
  fontScale,
  numberByQuestionId,
}: {
  section: MockTestSection;
  answers: AnswersMap;
  setAnswers: React.Dispatch<React.SetStateAction<AnswersMap>>;
  fontScale: number;
  numberByQuestionId: Map<string, number>;
}) {
  const groups = getOrSynthesizeGroups(section);
  const isReading = section.type === "reading";

  return (
    <div className={`grid gap-4 ${isReading && section.passage ? "lg:grid-cols-2" : ""}`}>
      {isReading && section.passage ? (
        <div className="lg:sticky lg:top-32 lg:max-h-[calc(100vh-10rem)] lg:overflow-auto">
          <div className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
            {section.partLabel ? (
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#1f2d57]">{section.partLabel}</p>
            ) : null}
            {section.passageTitle ? (
              <h2 className="mt-1 text-xl font-bold text-[#1f2d57]">{section.passageTitle}</h2>
            ) : null}
            {section.passageSubtitle ? (
              <p className="mt-1 text-sm italic text-[#5f739b]">{section.passageSubtitle}</p>
            ) : null}
            <div
              className="mt-3 whitespace-pre-line text-[15px] leading-7 text-[#2c3a5e]"
              style={{ fontSize: `${15 * fontScale}px`, lineHeight: 1.75 }}
            >
              {section.passage}
            </div>
          </div>
        </div>
      ) : null}

      <div className="space-y-4" style={{ fontSize: `${14 * fontScale}px` }}>
        {!isReading || !section.passage ? (
          <div className="rounded-2xl border border-[#dce5f5] bg-white p-4">
            <p className="text-xs uppercase tracking-[0.12em] text-[#6e7b9a]">Section</p>
            <h2 className="text-lg font-bold text-[#1f2d57]">{section.title}</h2>
            {section.instructions ? (
              <p className="mt-1 text-sm text-[#5f739b]">{section.instructions}</p>
            ) : null}
          </div>
        ) : null}

        {groups.map((group) => {
          const stages =
            group.stages && group.stages.length > 0
              ? group.stages
              : [{ id: `${group.id}-stage`, label: undefined, title: undefined, questions: group.questions }];
          const showStageHeaders = (group.stages?.length || 0) > 1;
          return (
            <section key={group.id} className="rounded-2xl border border-[#dce5f5] bg-[#fbfcff] p-4">
              <QuestionGroupHeader group={group} />
              <div className="space-y-4">
                {stages.map((stage, stageIdx) => (
                  <div key={stage.id}>
                    {showStageHeaders ? (
                      <div className="mb-2 flex items-center gap-2">
                        <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[#1f2d57] px-2 text-[10px] font-bold text-white">
                          {stage.label || `Stage ${stageIdx + 1}`}
                        </span>
                        {stage.title ? (
                          <span className="text-xs font-semibold text-[#5f739b]">{stage.title}</span>
                        ) : null}
                      </div>
                    ) : null}
                    <div className="space-y-3">
                      {stage.questions.map((question) => {
                        const number = numberByQuestionId.get(question.id) || 0;
                        return (
                          <div key={question.id} id={`q-${question.id}`}>
                            <QuestionRenderer
                              question={question}
                              questionNumber={number}
                              group={group}
                              value={answers[question.id] || ""}
                              onChange={(value) => setAnswers((prev) => ({ ...prev, [question.id]: value }))}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
