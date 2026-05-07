"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import SiteFooter from "@/components/site-footer";
import SiteHeader from "@/components/site-header";
import { getHeaderLinks } from "@/lib/site-navigation";
import { getSectionQuestions, isAnswerCorrect } from "@/lib/mock-test-scoring";
import type { MockTestAttempt, MockTestDefinition, MockTestQuestion, SiteContent } from "@/lib/types";

type Props = {
  test: MockTestDefinition | null;
  attempt: MockTestAttempt;
  content: SiteContent;
};

const submittedAtFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
});

function formatSubmittedAt(iso: string) {
  return submittedAtFormatter.format(new Date(iso));
}

function describeQuestionType(question: MockTestQuestion): string {
  switch (question.type) {
    case "true_false_not_given":
      return "True / False / Not Given";
    case "yes_no_not_given":
      return "Yes / No / Not Given";
    case "mcq":
    case "mcq_single":
      return "Multiple Choice";
    case "mcq_multi":
      return "Multiple Choice (multi-select)";
    case "gap_fill":
      return "Gap Fill";
    case "paragraph_matching":
      return "Paragraph Matching";
    case "matching_people":
      return "Matching with People";
    case "matching_headings":
      return "Matching Headings";
    default:
      return "Short Answer";
  }
}

export default function MockTestResultClient({ test, attempt, content }: Props) {
  const isReadingOnlyTest = Boolean(test?.sections.every((section) => section.type === "reading"));
  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    setIsDark(localStorage.getItem("del-theme") === "dark");
  }, []);
  useEffect(() => {
    document.body.classList.toggle("dark", isDark);
  }, [isDark]);
  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    localStorage.setItem("del-theme", nextDark ? "dark" : "light");
  };
  const mapQuickLinkHref = (href: string) => (href.startsWith("#") ? `/${href}` : href);
  const onStudentLogout = async () => {
    await fetch("/api/student/logout", { method: "POST" });
    window.location.href = "/";
  };

  const answersById = useMemo(() => {
    const map = new Map<string, string>();
    for (const answer of attempt.answers) map.set(answer.questionId, answer.value);
    return map;
  }, [attempt.answers]);

  const flatQuestions = useMemo(() => {
    if (!test) return [] as Array<{ question: MockTestQuestion; sectionTitle: string; sectionType: string; number: number }>;
    let counter = 0;
    const list: Array<{ question: MockTestQuestion; sectionTitle: string; sectionType: string; number: number }> = [];
    for (const section of test.sections) {
      for (const question of getSectionQuestions(section)) {
        counter += 1;
        list.push({
          question,
          sectionTitle: section.title,
          sectionType: section.type,
          number: question.number || counter,
        });
      }
    }
    return list;
  }, [test]);

  const totalCorrect = flatQuestions.filter(({ question }) =>
    isAnswerCorrect(question, answersById.get(question.id))
  ).length;

  const objectiveTotal = flatQuestions.filter(({ question }) => question.correctAnswer && question.correctAnswer.trim() !== "").length;

  return (
    <>
      <SiteHeader
        logoHref="/"
        links={getHeaderLinks({ includeReading: true, studentLoggedIn: true })}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onStudentLogout={onStudentLogout}
      />
      <div className="min-h-screen bg-[#eef2f9] p-4 md:p-6">
        <div className="mx-auto max-w-5xl space-y-4">
          <section className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
            <p className="text-xs uppercase tracking-[0.12em] text-[#6e7b9a]">
              {isReadingOnlyTest ? "Reading Test Result" : "Attempt Result"}
            </p>
            <h1 className="text-2xl font-bold text-[#1f2d57]">
              {test?.title || (isReadingOnlyTest ? "Reading Test" : "Mock Test")}
            </h1>
            <p className="mt-2 text-sm text-[#5f739b]">
              Status: {attempt.status.replace("_", " ")} · Submitted:{" "}
              {attempt.submittedAt ? formatSubmittedAt(attempt.submittedAt) : "Not submitted"}
            </p>
          </section>

          <section className="grid gap-3 sm:grid-cols-4">
            <article className="rounded-xl border border-[#dce5f5] bg-white p-4 shadow-sm">
              <p className="text-xs text-[#6e7b9a]">Correct</p>
              <p className="text-2xl font-bold text-[#1f2d57]">
                {totalCorrect}
                <span className="text-sm font-medium text-[#5f739b]">/{objectiveTotal || flatQuestions.length}</span>
              </p>
            </article>
            <article className="rounded-xl border border-[#dce5f5] bg-white p-4 shadow-sm">
              <p className="text-xs text-[#6e7b9a]">Total Marks</p>
              <p className="text-2xl font-bold text-[#1f2d57]">{attempt.totalEarnedMarks || 0}</p>
            </article>
            <article className="rounded-xl border border-[#dce5f5] bg-white p-4 shadow-sm">
              <p className="text-xs text-[#6e7b9a]">Max Marks</p>
              <p className="text-2xl font-bold text-[#1f2d57]">{attempt.totalMarks || 0}</p>
            </article>
            <article className="rounded-xl border border-[#dce5f5] bg-white p-4 shadow-sm">
              <p className="text-xs text-[#6e7b9a]">Answers Saved</p>
              <p className="text-2xl font-bold text-[#1f2d57]">{attempt.answers.length}</p>
            </article>
          </section>

          <section className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold text-[#1f2d57]">Section Breakdown</h2>
            <div className="mt-3 grid gap-2 md:grid-cols-2">
              {(attempt.sectionResults || []).map((section) => (
                <article key={section.sectionId} className="rounded-xl border border-[#e2eaf8] p-3">
                  <p className="font-medium capitalize text-[#1f2d57]">{section.sectionType}</p>
                  <p className="text-sm text-[#5f739b]">
                    Score: {section.earnedMarks}/{section.totalMarks} · Correct: {section.correctCount}/
                    {section.totalQuestions}
                    {typeof section.band === "number" ? ` · Band ${section.band}` : ""}
                    {section.reviewStatus ? ` · ${section.reviewStatus.replace("_", " ")}` : ""}
                  </p>
                </article>
              ))}
            </div>
          </section>

          {test ? (
            <section className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-[#1f2d57]">Answer Key</h2>
                <p className="text-xs text-[#5f739b]">
                  Green = correct · Red = incorrect · Grey = not auto-scored / pending review
                </p>
              </div>
              <div className="overflow-x-auto rounded-xl border border-[#e2eaf8]">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#f3f6fc] text-xs uppercase tracking-wide text-[#5f739b]">
                    <tr>
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Type</th>
                      <th className="px-3 py-2">Your Answer</th>
                      <th className="px-3 py-2">Correct Answer</th>
                      <th className="px-3 py-2 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {flatQuestions.map(({ question, number }) => {
                      const userAnswer = answersById.get(question.id) || "";
                      const expected = (question.correctAnswer || "").trim();
                      const isObjective = Boolean(expected);
                      const correct = isObjective && isAnswerCorrect(question, userAnswer);
                      const incorrect = isObjective && !correct && userAnswer.trim() !== "";
                      const blank = userAnswer.trim() === "";
                      return (
                        <tr key={question.id} className="border-t border-[#eef1f9]">
                          <td className="px-3 py-2 font-bold text-[#1f2d57]">{number}</td>
                          <td className="px-3 py-2 text-xs text-[#5f739b]">
                            {describeQuestionType(question)}
                          </td>
                          <td
                            className={`px-3 py-2 ${
                              !isObjective
                                ? "text-[#5f739b]"
                                : correct
                                  ? "text-[#1f7a4d]"
                                  : incorrect
                                    ? "text-[#9b2f2f]"
                                    : "text-[#5f739b]"
                            }`}
                          >
                            {blank ? <span className="italic text-[#aab2c9]">no answer</span> : userAnswer}
                          </td>
                          <td className="px-3 py-2 text-[#334164]">
                            {expected || <span className="italic text-[#aab2c9]">—</span>}
                          </td>
                          <td className="px-3 py-2 text-right">
                            {!isObjective ? (
                              <span className="rounded-full bg-[#eef1f9] px-2 py-0.5 text-[10px] font-semibold text-[#5f739b]">
                                pending
                              </span>
                            ) : correct ? (
                              <span className="rounded-full bg-[#e2f7ec] px-2 py-0.5 text-[10px] font-semibold text-[#1f7a4d]">
                                correct
                              </span>
                            ) : (
                              <span className="rounded-full bg-[#fdecec] px-2 py-0.5 text-[10px] font-semibold text-[#9b2f2f]">
                                incorrect
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Link href="/mock-tests" className="rounded-full border border-[#d8e2f5] bg-white px-4 py-2 text-sm">
              Back to Mock Tests
            </Link>
            <Link href="/student" className="rounded-full border border-[#d8e2f5] bg-white px-4 py-2 text-sm">
              Student Dashboard
            </Link>
            {test ? (
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      "Start a fresh attempt? Your current result remains saved as your latest submission record."
                    )
                  ) {
                    window.location.href = `/mock-tests/${encodeURIComponent(test.id)}?retake=1`;
                  }
                }}
                className="rounded-full bg-[#1f7a4d] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#176039]"
              >
                ↻ Retake Test
              </button>
            ) : null}
          </div>
        </div>
      </div>
      <SiteFooter
        footer={content.footer}
        whatsappNumber={content.branding.whatsappNumber}
        mapQuickLinkHref={mapQuickLinkHref}
      />
    </>
  );
}
