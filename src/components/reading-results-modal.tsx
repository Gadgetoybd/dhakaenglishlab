"use client";

import { useEffect, useMemo } from "react";
import type { ReadingQuestionPublic, ReadingReviewItem } from "@/lib/reading-db-types";
import { formatTimeTaken } from "@/lib/mock-test-timer";
import { formatAnswerForReviewDisplay } from "@/lib/reading-question-ui";

export function ReadingResultsModal({
  open,
  onClose,
  onRetake,
  testTitle,
  reviewItems,
  questions,
  correctCount,
  total,
  timeTakenSeconds,
  retaking,
  opaqueBackdrop,
}: {
  open: boolean;
  onClose: () => void;
  onRetake: () => void;
  testTitle: string;
  reviewItems: ReadingReviewItem[];
  questions: ReadingQuestionPublic[];
  correctCount: number;
  total: number;
  /** Elapsed time on submit (mock tests). */
  timeTakenSeconds?: number | null;
  retaking: boolean;
  /** Stronger dim when the page body is hidden (e.g. dashboard-only popup). */
  opaqueBackdrop?: boolean;
}) {
  const qById = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);
  const sorted = useMemo(
    () =>
      [...reviewItems].sort((a, b) => a.question_no - b.question_no || a.question_id.localeCompare(b.question_id)),
    [reviewItems]
  );
  const pct = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <button
        type="button"
        className={`absolute inset-0 ${opaqueBackdrop ? "bg-black/80" : "bg-black/50"}`}
        aria-label="Close results"
        onClick={onClose}
      />
      <div
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#e3e8f2] bg-white shadow-2xl dark:border-[#2a3348] dark:bg-[#151a24]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-[#e8ecf3] px-5 py-4 dark:border-[#2a3348]">
          <h2 className="text-lg font-semibold text-[#1a2440] dark:text-[#e8ecf3]">Your results</h2>
          <p className="mt-1 text-sm text-[#5b6877] dark:text-[#9aa5b8]">{testTitle}</p>
          <p className="mt-3 text-2xl font-bold text-[#1f2d57] dark:text-white">
            {correctCount}{" "}
            <span className="text-base font-semibold text-[#5b6877] dark:text-[#9aa5b8]">/ {total} correct</span>
            <span className="ml-2 text-base font-medium text-[#5b6877] dark:text-[#9aa5b8]">({pct}%)</span>
          </p>
          {timeTakenSeconds != null ? (
            <p className="mt-2 text-sm font-medium text-[#334164] dark:text-[#c5cedd]">
              Time taken:{" "}
              <span className="font-mono text-[#1f2d57] dark:text-white">{formatTimeTaken(timeTakenSeconds)}</span>
            </p>
          ) : null}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3">
          <ul className="space-y-3">
            {sorted.map((rev) => {
              const q = qById.get(rev.question_id);
              const opts = q?.options ?? null;
              const userShown = formatAnswerForReviewDisplay(rev.question_type, opts, rev.user_answer).trim();
              const correctShown = formatAnswerForReviewDisplay(rev.question_type, opts, rev.correct_answer).trim();
              return (
                <li
                  key={rev.question_id}
                  className={`rounded-lg border p-3 text-sm ${
                    rev.is_correct
                      ? "border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-emerald-950/20"
                      : "border-rose-200 bg-rose-50/40 dark:border-rose-900/50 dark:bg-rose-950/20"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#1a2440] dark:text-[#e8ecf3]">Question {rev.question_no}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        rev.is_correct
                          ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200"
                          : "bg-rose-100 text-rose-900 dark:bg-rose-900/40 dark:text-rose-200"
                      }`}
                    >
                      {rev.is_correct ? "Correct" : "Incorrect"}
                    </span>
                  </div>
                  <p className="mt-1 text-[#334164] dark:text-[#c5cedd]">{rev.question_text}</p>
                  <p className="mt-2">
                    <span className="font-medium text-[#1a2440] dark:text-[#e8ecf3]">Your answer: </span>
                    <span
                      className={rev.is_correct ? "text-emerald-800 dark:text-emerald-300" : "text-rose-800 dark:text-rose-300"}
                    >
                      {userShown || "—"}
                    </span>
                  </p>
                  <p className="mt-1">
                    <span className="font-medium text-[#1a2440] dark:text-[#e8ecf3]">Correct: </span>
                    <span className="text-[#29344f] dark:text-[#b8c2d4]">{correctShown || "—"}</span>
                  </p>
                  {rev.explanation ? (
                    <p className="mt-2 rounded-md border border-[#e3e8f2] bg-[#fbfcff] p-2 text-[#334164] dark:border-[#2a3348] dark:bg-[#1a1f2e] dark:text-[#c5cedd]">
                      <span className="font-semibold">Explanation: </span>
                      {rev.explanation}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#e8ecf3] px-5 py-4 dark:border-[#2a3348]">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={retaking}>
            Close
          </button>
          <button type="button" className="btn btn-primary" onClick={onRetake} disabled={retaking}>
            {retaking ? "Resetting…" : "Retake test"}
          </button>
        </div>
      </div>
    </div>
  );
}
