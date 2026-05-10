"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ReadingResultsModal } from "@/components/reading-results-modal";
import SiteHeader from "@/components/site-header";
import { getHeaderLinks } from "@/lib/site-navigation";
import type { ReadingPassagePublic, ReadingQuestionPublic, ReadingReviewItem } from "@/lib/reading-db-types";
import {
  formatAnswerForReviewDisplay,
  getGapPrompts,
  getMatchingSides,
  getMcqChoices,
  parseGapAnswers,
  parseMatchingAnswer,
  stringifyGapAnswers,
  stringifyMatchingAnswer,
} from "@/lib/reading-question-ui";

const GUEST_STORAGE_KEY = "del_reading_guest";

type SessionResponse = {
  ok: boolean;
  test?: { id: string; title: string; slug: string | null };
  passages?: ReadingPassagePublic[];
  questions?: ReadingQuestionPublic[];
  savedAnswers?: Record<string, string>;
  error?: string;
};

function useGuestSessionId(studentLoggedIn: boolean) {
  const [guestId, setGuestId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (studentLoggedIn) {
        setGuestId(null);
        return;
      }
      let id = sessionStorage.getItem(GUEST_STORAGE_KEY);
      if (!id) {
        id = crypto.randomUUID();
        sessionStorage.setItem(GUEST_STORAGE_KEY, id);
      }
      setGuestId(id);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [studentLoggedIn]);

  return guestId;
}

function sortPassages(p: ReadingPassagePublic[]) {
  return [...p].sort((a, b) => a.order_no - b.order_no || a.title.localeCompare(b.title));
}

function sortQuestions(q: ReadingQuestionPublic[]) {
  return [...q].sort((a, b) => a.order_no - b.order_no || a.question_no - b.question_no);
}

function buildFlatQuestionOrder(passages: ReadingPassagePublic[], questions: ReadingQuestionPublic[]) {
  const byPassage = new Map<string, ReadingQuestionPublic[]>();
  for (const q of questions) {
    const list = byPassage.get(q.passage_id) || [];
    list.push(q);
    byPassage.set(q.passage_id, list);
  }
  const ordered: ReadingQuestionPublic[] = [];
  for (const p of sortPassages(passages)) {
    ordered.push(...sortQuestions(byPassage.get(p.id) || []));
  }
  return ordered;
}

const DEFAULT_LIST_BASE = "/reading/practice";

type Props = {
  testId: string;
  studentLoggedIn?: boolean;
  /** Catalog + “all tests” links, e.g. `/mock-tests`. */
  listBasePath?: string;
  /** Open full results from dashboard link (`?view=result`). Mock + signed-in only from server. */
  openResultView?: boolean;
};

export default function ReadingPracticeSessionClient({
  testId,
  studentLoggedIn = false,
  listBasePath = DEFAULT_LIST_BASE,
  openResultView = false,
}: Props) {
  const [isDark, setIsDark] = useState(false);
  const guestId = useGuestSessionId(studentLoggedIn);
  const resultViewOpenedRef = useRef(false);
  const answersRef = useRef<Record<string, string>>({});

  const [loadError, setLoadError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [passages, setPassages] = useState<ReadingPassagePublic[]>([]);
  const [questions, setQuestions] = useState<ReadingQuestionPublic[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  answersRef.current = answers;
  const [activeQuestionId, setActiveQuestionId] = useState<string | null>(null);
  const [reviewMode, setReviewMode] = useState(false);
  const [reviewItems, setReviewItems] = useState<ReadingReviewItem[] | null>(null);
  const [resultsModalOpen, setResultsModalOpen] = useState(false);
  const [scoreCorrect, setScoreCorrect] = useState(0);
  const [scoreTotal, setScoreTotal] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [retaking, setRetaking] = useState(false);
  /** Dashboard “View result”: show only modal, hide passage/questions until modal closes. */
  const [resultsPopupOnly, setResultsPopupOnly] = useState(false);

  const saveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const flatQuestions = useMemo(
    () => buildFlatQuestionOrder(passages, questions),
    [passages, questions]
  );

  const activeIndex = useMemo(() => {
    if (!activeQuestionId) return -1;
    return flatQuestions.findIndex((q) => q.id === activeQuestionId);
  }, [activeQuestionId, flatQuestions]);

  const activePassage = useMemo(() => {
    if (!activeQuestionId) return sortPassages(passages)[0] || null;
    const q = questions.find((x) => x.id === activeQuestionId);
    if (!q) return sortPassages(passages)[0] || null;
    return passages.find((p) => p.id === q.passage_id) || null;
  }, [activeQuestionId, passages, questions]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const dark = localStorage.getItem("del-theme") === "dark";
    const timer = window.setTimeout(() => {
      setIsDark(dark);
      document.body.classList.toggle("dark", dark);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("dark", isDark);
  }, [isDark]);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.body.classList.toggle("dark", next);
    localStorage.setItem("del-theme", next ? "dark" : "light");
  };

  const onStudentLogout = async () => {
    await fetch("/api/student/logout", { method: "POST" });
    window.location.href = "/";
  };

  const isMockRoute = listBasePath === "/mock-tests";
  const listEyebrow = isMockRoute ? "Mock test" : "Reading practice";

  useEffect(() => {
    if (!studentLoggedIn && !guestId) return;

    let cancelled = false;
    (async () => {
      try {
        const qs = studentLoggedIn ? "" : `?guest=${encodeURIComponent(guestId!)}`;
        const res = await fetch(`/api/reading/tests/${encodeURIComponent(testId)}/session${qs}`);
        const data = (await res.json()) as SessionResponse;
        if (cancelled) return;
        if (!res.ok || !data.ok || !data.test || !data.passages || !data.questions) {
          setLoadError(data.error || "Could not load the test session.");
          return;
        }
        setTitle(data.test.title);
        setPassages(data.passages);
        setQuestions(data.questions);
        const merged = { ...(data.savedAnswers || {}) };
        setAnswers(merged);
        const flat = buildFlatQuestionOrder(data.passages, data.questions);
        setActiveQuestionId(flat[0]?.id ?? null);
        setLoadError(null);
      } catch {
        if (!cancelled) setLoadError("Could not load the test session.");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [testId, studentLoggedIn, guestId]);

  useEffect(() => {
    if (!openResultView || !studentLoggedIn) return;
    if (loadError || !title || questions.length === 0) return;
    if (resultViewOpenedRef.current) return;
    resultViewOpenedRef.current = true;
    const snapshot = { ...answersRef.current };

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/reading/tests/${encodeURIComponent(testId)}/review`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers: snapshot }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          review?: ReadingReviewItem[];
          correctCount?: number;
          total?: number;
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok || !data.ok || !data.review) {
          resultViewOpenedRef.current = false;
          alert(data.error || "Could not load your results. Try opening the test and submitting again.");
          return;
        }
        const total = typeof data.total === "number" ? data.total : data.review.length;
        const correct =
          typeof data.correctCount === "number" ? data.correctCount : data.review.filter((r) => r.is_correct).length;
        setReviewItems(data.review);
        setScoreCorrect(correct);
        setScoreTotal(total);
        setReviewMode(false);
        setResultsPopupOnly(true);
        setResultsModalOpen(true);
        const cleanPath = `${listBasePath}/${encodeURIComponent(testId)}`;
        if (typeof window !== "undefined") {
          window.history.replaceState(window.history.state, "", cleanPath);
        }
      } catch {
        resultViewOpenedRef.current = false;
        alert("Could not load your results.");
      }
    })();

    return () => {
      cancelled = true;
      resultViewOpenedRef.current = false;
    };
  }, [openResultView, studentLoggedIn, loadError, title, questions.length, testId, listBasePath]);

  const scheduleSave = useCallback(
    (questionId: string, value: string) => {
      if (reviewMode) return;
      if (!studentLoggedIn && !guestId) return;

      const prevTimer = saveTimers.current[questionId];
      if (prevTimer) clearTimeout(prevTimer);

      saveTimers.current[questionId] = setTimeout(async () => {
        try {
          await fetch("/api/reading/answers", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              question_id: questionId,
              answer: value,
              guest_session_id: studentLoggedIn ? undefined : guestId,
            }),
          });
        } catch {
          /* ignore */
        }
      }, 450);
    },
    [guestId, reviewMode, studentLoggedIn]
  );

  const setAnswer = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    scheduleSave(questionId, value);
  };

  const scrollToQuestion = (questionId: string) => {
    setActiveQuestionId(questionId);
    window.requestAnimationFrame(() => {
      document.getElementById(`reading-q-${questionId}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const goPrev = () => {
    if (activeIndex <= 0) return;
    const prev = flatQuestions[activeIndex - 1];
    if (prev) scrollToQuestion(prev.id);
  };

  const goNext = () => {
    if (activeIndex < 0 || activeIndex >= flatQuestions.length - 1) return;
    const next = flatQuestions[activeIndex + 1];
    if (next) scrollToQuestion(next.id);
  };

  const onSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/reading/tests/${encodeURIComponent(testId)}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        review?: ReadingReviewItem[];
        correctCount?: number;
        total?: number;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.review) {
        alert(data.error || "Could not generate the review.");
        return;
      }
      const total = typeof data.total === "number" ? data.total : data.review.length;
      const correct =
        typeof data.correctCount === "number" ? data.correctCount : data.review.filter((r) => r.is_correct).length;
      setReviewItems(data.review);
      setScoreCorrect(correct);
      setScoreTotal(total);
      setReviewMode(true);
      setResultsModalOpen(true);
      if (studentLoggedIn) {
        void fetch("/api/student/reading-mock-submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            test_id: testId,
            correct_count: correct,
            total,
          }),
        }).catch(() => {});
      }
    } catch {
      alert("Could not generate the review.");
    } finally {
      setSubmitting(false);
    }
  };

  const onRetakeTest = async () => {
    if (!window.confirm("Clear all your answers for this test and start again?")) return;
    if (!studentLoggedIn && !guestId) {
      alert("Session not ready. Please refresh the page.");
      return;
    }
    setRetaking(true);
    try {
      const res = await fetch(`/api/reading/tests/${encodeURIComponent(testId)}/reset`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guest_session_id: studentLoggedIn ? undefined : guestId }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        alert(data.error || "Could not reset the test.");
        return;
      }
      for (const t of Object.values(saveTimers.current)) clearTimeout(t);
      saveTimers.current = {};
      setAnswers({});
      setReviewItems(null);
      setReviewMode(false);
      setResultsModalOpen(false);
      setResultsPopupOnly(false);
      setScoreCorrect(0);
      setScoreTotal(0);
      const flat = buildFlatQuestionOrder(passages, questions);
      setActiveQuestionId(flat[0]?.id ?? null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      alert("Could not reset the test.");
    } finally {
      setRetaking(false);
    }
  };

  const reviewById = useMemo(() => {
    const m = new Map<string, ReadingReviewItem>();
    for (const r of reviewItems || []) m.set(r.question_id, r);
    return m;
  }, [reviewItems]);

  const renderQuestionBody = (q: ReadingQuestionPublic) => {
    const value = answers[q.id] ?? "";
    const rev = reviewMode ? reviewById.get(q.id) : undefined;

    if (reviewMode && rev) {
      const userShown = formatAnswerForReviewDisplay(q.question_type, q.options, rev.user_answer).trim();
      const correctShown = formatAnswerForReviewDisplay(q.question_type, q.options, rev.correct_answer).trim();
      return (
        <div className="reading-review-block mt-2 space-y-2 text-sm">
          <p>
            <span className="font-semibold text-[#1a2440]">Your answer: </span>
            <span className={rev.is_correct ? "text-emerald-700" : "text-rose-700"}>
              {userShown || "—"}
            </span>
          </p>
          <p>
            <span className="font-semibold text-[#1a2440]">Correct: </span>
            <span className="text-[#29344f]">{correctShown || "—"}</span>
          </p>
          {rev.explanation ? (
            <p className="rounded-md border border-[#e3e8f2] bg-[#fbfcff] p-2 text-[#334164]">
              <span className="font-semibold">Explanation: </span>
              {rev.explanation}
            </p>
          ) : null}
        </div>
      );
    }

    switch (q.question_type) {
      case "mcq": {
        const choices = getMcqChoices(q.options);
        if (choices.length === 0) {
          return (
            <p className="mt-2 text-sm text-amber-800 dark:text-amber-200/90">
              No multiple-choice options could be read from saved JSON. Use an array like [&quot;Opt A&quot;,&quot;Opt
              B&quot;], or <code className="rounded bg-black/5 px-1 dark:bg-white/10">{`{"A":"…","B":"…"}`}</code>, or{" "}
              <code className="rounded bg-black/5 px-1 dark:bg-white/10">{`{"choices":["…","…"]}`}</code> in admin, then
              save again.
            </p>
          );
        }
        return (
          <div className="reading-option-list mt-2">
            {choices.map((opt, i) => {
              const checked = value === opt;
              return (
                <label
                  key={`${q.id}-${i}-${opt}`}
                  className={`reading-option-item ${checked ? "ring-1 ring-[#1f2d57]" : ""}`}
                >
                  <input
                    type="radio"
                    className="mt-0.5"
                    name={`mcq-${q.id}`}
                    checked={checked}
                    onChange={() => setAnswer(q.id, opt)}
                  />
                  <span>{opt}</span>
                </label>
              );
            })}
          </div>
        );
      }
      case "true_false_not_given":
        return (
          <div className="mt-2 flex flex-wrap gap-2">
            {(["TRUE", "FALSE", "NOT GIVEN"] as const).map((opt) => {
              const checked = value === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    checked
                      ? "border-[#1f2d57] bg-[#1f2d57] text-white"
                      : "border-[#d8e2f5] bg-white text-[#334164]"
                  }`}
                  onClick={() => setAnswer(q.id, opt)}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        );
      case "note_completion":
      case "short_answer":
        return (
          <input
            type="text"
            className="mt-2 w-full rounded-md border border-[#c9d4ee] bg-white px-2 py-1.5 text-sm"
            value={value}
            onChange={(e) => setAnswer(q.id, e.target.value)}
            placeholder="Your answer"
          />
        );
      case "filling_the_gaps": {
        const prompts = getGapPrompts(q.options);
        const ansMap = parseGapAnswers(value);
        return (
          <div className="mt-2 grid gap-2">
            {prompts.map((prompt, idx) => {
              const key = String(idx);
              const v = ansMap[key] ?? "";
              return (
                <label key={key} className="text-xs text-[#5b6877]">
                  <span className="mb-1 block">
                    Blank {idx + 1}
                    {prompt.trim() ? `: ${prompt}` : ""}
                  </span>
                  <input
                    type="text"
                    className="w-full rounded-md border border-[#c9d4ee] bg-white px-2 py-1.5 text-sm"
                    value={v}
                    onChange={(e) => {
                      const next = { ...ansMap, [key]: e.target.value };
                      setAnswer(q.id, stringifyGapAnswers(next));
                    }}
                    placeholder={`Answer for blank ${idx + 1}`}
                  />
                </label>
              );
            })}
            {prompts.length === 0 ? (
              <p className="text-sm text-amber-800">No blanks configured for this question.</p>
            ) : null}
          </div>
        );
      }
      case "matching": {
        const { left, right } = getMatchingSides(q.options);
        const map = parseMatchingAnswer(value);
        return (
          <div className="mt-2 grid gap-2">
            {left.map((label, idx) => {
              const key = String(idx);
              const selected = map[key] ?? "";
              return (
                <div key={key} className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="min-w-[8rem] font-medium text-[#1a2440]">{label}</span>
                  <select
                    className="min-w-[10rem] rounded-md border border-[#c9d4ee] bg-white px-2 py-1 text-sm"
                    value={selected}
                    onChange={(e) => {
                      const next = { ...map, [key]: e.target.value };
                      setAnswer(q.id, stringifyMatchingAnswer(next));
                    }}
                  >
                    <option value="">Select…</option>
                    {right.map((r, j) => (
                      <option key={`${key}-${j}`} value={String(j)}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>
        );
      }
      default:
        return <p className="mt-2 text-sm text-rose-600">Unsupported question type.</p>;
    }
  };

  if (loadError) {
    return (
      <>
        <SiteHeader
          logoHref="/"
          links={getHeaderLinks({ includeReading: true, studentLoggedIn })}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          onSearch={() => {
            window.location.href = "/reading";
          }}
          onStudentLogout={studentLoggedIn ? onStudentLogout : undefined}
        />
        <main className="reading-fullpage-main">
          <section className="reading-fullpage-section">
            <div className="container py-10">
              <p className="text-[#b4232c]">{loadError}</p>
              <Link href={listBasePath} className="btn btn-primary mt-4 inline-flex">
                Back to tests
              </Link>
            </div>
          </section>
        </main>
      </>
    );
  }

  const bootstrappingGuest = !studentLoggedIn && guestId === null;
  const sessionPending =
    bootstrappingGuest || (!loadError && !title && (studentLoggedIn || Boolean(guestId)));

  if (sessionPending) {
    return (
      <>
        <SiteHeader
          logoHref="/"
          links={getHeaderLinks({ includeReading: true, studentLoggedIn })}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          onSearch={() => {
            window.location.href = "/reading";
          }}
          onStudentLogout={studentLoggedIn ? onStudentLogout : undefined}
        />
        <main className="reading-fullpage-main">
          <section className="reading-fullpage-section">
            <div className="container py-10">
              <p className="text-[#5b6877]">Loading…</p>
            </div>
          </section>
        </main>
      </>
    );
  }

  return (
    <>
      <SiteHeader
        logoHref="/"
        links={getHeaderLinks({ includeReading: true, studentLoggedIn })}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onSearch={() => {
          window.location.href = "/reading";
        }}
        onStudentLogout={studentLoggedIn ? onStudentLogout : undefined}
      />

      <main
        className={
          resultsPopupOnly && resultsModalOpen
            ? "reading-fullpage-main reading-test-page reading-session--popup-results-only"
            : "reading-fullpage-main reading-test-page"
        }
      >
        <section className="reading-fullpage-section">
          <div className="container">
            <div className="reading-fullpage-toolbar">
              <div className="reading-fullpage-title">
                <p className="eyebrow">{listEyebrow}</p>
                <h1>{title}</h1>
              </div>
              <div className="reading-fullpage-actions">
                <Link href={listBasePath} className="btn btn-secondary">
                  All tests
                </Link>
                {!isMockRoute ? (
                  <Link href="/reading" className="btn btn-primary">
                    Reading home
                  </Link>
                ) : null}
              </div>
            </div>

            <div className="reading-exam-grid">
              <article className="reading-passage-panel">
                <div className="reading-panel-head">
                  <h3>{activePassage?.title || "Passage"}</h3>
                  <p>Read the passage, then answer the questions on the right.</p>
                </div>
                <div className="max-h-[760px] overflow-y-auto p-3 text-sm leading-relaxed text-[#1a2440]">
                  {activePassage?.passage_image ? (
                    // eslint-disable-next-line @next/next/no-img-element -- arbitrary admin-provided image URLs
                    <img
                      src={activePassage.passage_image}
                      alt=""
                      className="mb-3 max-h-64 w-auto rounded-md border border-[#e3e8f2] object-contain"
                    />
                  ) : null}
                  <div className="whitespace-pre-wrap">{activePassage?.passage_text || "—"}</div>
                </div>
              </article>

              <aside className="reading-quiz-panel">
                <div className="reading-panel-head">
                  <h3>Questions</h3>
                  <p>
                    {reviewMode
                      ? "Review your answers below."
                      : "Click a number to jump. Answers save automatically."}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1 border-b border-[#e8ecf3] px-2 py-2">
                  {flatQuestions.map((q) => {
                    const rev = reviewMode ? reviewById.get(q.id) : undefined;
                    const isActive = q.id === activeQuestionId;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        className={`h-8 min-w-8 rounded-md border px-2 text-xs font-semibold ${
                          isActive ? "border-[#1f2d57] bg-[#1f2d57] text-white" : "border-[#d8e2f5] bg-white"
                        } ${
                          reviewMode && rev
                            ? rev.is_correct
                              ? "border-emerald-500"
                              : "border-rose-400"
                            : ""
                        }`}
                        onClick={() => scrollToQuestion(q.id)}
                      >
                        {q.question_no}
                      </button>
                    );
                  })}
                </div>

                <div className="reading-question-list">
                  {flatQuestions.length === 0 ? (
                    <p className="p-3 text-sm text-[#5b6877]">
                      No questions are loaded for this test. In admin, add questions under a passage for this test (each
                      question must belong to a passage), save, and confirm the test is published.
                    </p>
                  ) : (
                    flatQuestions.map((q) => {
                      const rev = reviewMode ? reviewById.get(q.id) : undefined;
                      return (
                        <div
                          key={q.id}
                          id={`reading-q-${q.id}`}
                          className={`reading-question-card ${
                            reviewMode && rev
                              ? rev.is_correct
                                ? "border-emerald-200 bg-emerald-50/40"
                                : "border-rose-200 bg-rose-50/30"
                              : ""
                          }`}
                        >
                          <p className="reading-question-title">
                            Question {q.question_no}
                            {reviewMode && rev ? (
                              <span className="ml-2 text-xs font-normal text-[#5b6877]">
                                {rev.is_correct ? "Correct" : "Incorrect"}
                              </span>
                            ) : null}
                          </p>
                          <p className="text-sm text-[#334164]">{q.question_text}</p>
                          {renderQuestionBody(q)}
                        </div>
                      );
                    })
                  )}
                </div>

                {!reviewMode ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e8ecf3] p-3">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={goPrev}
                        disabled={activeIndex <= 0}
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={goNext}
                        disabled={activeIndex < 0 || activeIndex >= flatQuestions.length - 1}
                      >
                        Next
                      </button>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => void onSubmit()}
                      disabled={submitting || flatQuestions.length === 0}
                    >
                      {submitting ? "Submitting…" : "Submit"}
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 border-t border-[#e8ecf3] p-3 text-sm text-[#334164]">
                    {reviewItems ? (
                      <p>
                        Score:{" "}
                        <strong>
                          {reviewItems.filter((r) => r.is_correct).length} / {reviewItems.length}
                        </strong>
                      </p>
                    ) : null}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => setResultsModalOpen(true)}
                      >
                        View full results
                      </button>
                      <button type="button" className="btn btn-primary" onClick={() => void onRetakeTest()} disabled={retaking}>
                        {retaking ? "Resetting…" : "Retake test"}
                      </button>
                    </div>
                  </div>
                )}
              </aside>
            </div>
          </div>
        </section>
      </main>

      {reviewItems ? (
        <ReadingResultsModal
          open={resultsModalOpen}
          onClose={() => {
            setResultsModalOpen(false);
            if (resultsPopupOnly) {
              setResultsPopupOnly(false);
              setReviewItems(null);
            }
          }}
          onRetake={() => void onRetakeTest()}
          testTitle={title}
          reviewItems={reviewItems}
          questions={questions}
          correctCount={scoreCorrect}
          total={scoreTotal}
          retaking={retaking}
          opaqueBackdrop={resultsPopupOnly}
        />
      ) : null}
    </>
  );
}
