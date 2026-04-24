"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import SiteHeader from "@/components/site-header";
import { getHeaderLinks } from "@/lib/site-navigation";
import type { SiteContent } from "@/lib/types";

type Props = {
  content: SiteContent;
  initialTestId?: string;
  studentLoggedIn?: boolean;
};

const READING_TEST = {
  questions: [
    {
      id: 1,
      prompt: "Urban farming in Paris mainly uses what type of growing method?",
      options: ["Traditional soil beds", "Soil-free aeroponic towers", "Only hydroponic pools", "Underground beds"],
      correctOption: "Soil-free aeroponic towers",
    },
    {
      id: 2,
      prompt: "According to the passage, water use in this method is reduced by roughly:",
      options: ["20%", "50%", "75%", "90%"],
      correctOption: "90%",
    },
    {
      id: 3,
      prompt: "One key challenge of urban farming mentioned is:",
      options: [
        "No demand for produce",
        "Very high electricity usage only",
        "Practical space constraints in cities",
        "No possible crop varieties",
      ],
      correctOption: "Practical space constraints in cities",
    },
    {
      id: 4,
      prompt: "In Pennsylvania forest management, high-grading mostly caused:",
      options: [
        "More healthy regeneration",
        "A legacy of low-use wood",
        "Fewer weak trees",
        "Higher biodiversity immediately",
      ],
      correctOption: "A legacy of low-use wood",
    },
    {
      id: 5,
      prompt: "A Timber Stand Improvement (TSI) cut mainly helps by:",
      options: [
        "Removing all mature trees",
        "Leaving only invasive plants",
        "Giving light and space to better stems",
        "Stopping all harvesting",
      ],
      correctOption: "Giving light and space to better stems",
    },
    {
      id: 6,
      prompt: "In the space junk passage, one major risk is:",
      options: [
        "Lack of satellites",
        "Runaway cascade of collisions",
        "No tracking technology at all",
        "No international cooperation",
      ],
      correctOption: "Runaway cascade of collisions",
    },
  ],
};

export default function ReadingTestPageClient({
  content,
  initialTestId,
  studentLoggedIn = false,
}: Props) {
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("del-theme") === "dark";
  });
  const [isPdfFocusMode, setIsPdfFocusMode] = useState(true);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);

  const readingTests =
    content.reading?.tests && content.reading.tests.length
      ? content.reading.tests
      : [
          {
            id: "test-1",
            title: "Test 1",
            pdfUrl:
              content.reading?.pdfUrl || "/reading-tests/cambridge-ielts-18-academic-reading-test-1.pdf",
          },
        ];

  const defaultActiveTestId = content.reading?.activeTestId || readingTests[0]?.id;
  const initialSelectedId =
    initialTestId && readingTests.some((item) => item.id === initialTestId)
      ? initialTestId
      : defaultActiveTestId;
  const [selectedTestId, setSelectedTestId] = useState(initialSelectedId);
  const selectedTest = readingTests.find((item) => item.id === selectedTestId) || readingTests[0];
  const readingPdfUrl =
    selectedTest?.pdfUrl || "/reading-tests/cambridge-ielts-18-academic-reading-test-1.pdf";
  const totalQuestions = READING_TEST.questions.length;
  const correctCount = READING_TEST.questions.filter(
    (question) => answers[question.id] && answers[question.id] === question.correctOption
  ).length;

  useEffect(() => {
    document.body.classList.toggle("dark", isDark);
  }, [isDark]);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    document.body.classList.toggle("dark", nextDark);
    localStorage.setItem("del-theme", nextDark ? "dark" : "light");
  };

  const handleSearch = () => {
    window.location.href = "/reading";
  };

  const handleSubmitAnswers = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitted(true);
  };

  const handleResetAnswers = () => {
    setAnswers({});
    setIsSubmitted(false);
  };

  const onStudentLogout = async () => {
    await fetch("/api/student/logout", { method: "POST" });
    window.location.href = "/";
  };

  const viewerPdfUrl = `${readingPdfUrl}#toolbar=1&navpanes=1&scrollbar=1&page=1&view=FitH`;

  return (
    <>
      <SiteHeader
        logoHref="/"
        links={getHeaderLinks({ includeReading: true, studentLoggedIn })}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onSearch={handleSearch}
        onStudentLogout={studentLoggedIn ? onStudentLogout : undefined}
      />

      <main
        className={`reading-fullpage-main reading-test-page ${
          isPdfFocusMode ? "reading-test-focus-mode" : ""
        }`}
      >
        <section className="reading-fullpage-section">
          <div className="container">
            <div className="reading-fullpage-toolbar">
              <div className="reading-fullpage-title">
                <p className="eyebrow">Reading Test</p>
                <h1>{selectedTest?.title || "IELTS Reading Test"}</h1>
              </div>

              <div className="reading-fullpage-actions">
                <div className="reading-test-select-wrap">
                  <select
                    className="reading-test-select"
                    value={selectedTest?.id}
                    onChange={(event) => setSelectedTestId(event.target.value)}
                  >
                    {readingTests.map((test) => (
                      <option key={test.id} value={test.id}>
                        {test.title}
                      </option>
                    ))}
                  </select>
                </div>
                <a href={readingPdfUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
                  New Tab
                </a>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setIsPdfFocusMode((prev) => !prev)}
                >
                  {isPdfFocusMode ? "Show Questions" : "PDF Focus Mode"}
                </button>
                <Link href="/reading" className="btn btn-primary">
                  Back to Reading
                </Link>
              </div>
            </div>

            <div className={`reading-exam-grid ${isPdfFocusMode ? "pdf-focus" : ""}`}>
              <article className="reading-passage-panel">
                <div className="reading-panel-head">
                  <h3>Reading Passage</h3>
                  <p>Read carefully, then answer the questions from the right panel.</p>
                </div>
                <div className="reading-pdf-frame">
                  <iframe src={viewerPdfUrl} title="Full page IELTS Reading PDF" className="reading-pdf-iframe" />
                </div>
              </article>

              <article className="reading-quiz-panel">
                <div className="reading-panel-head">
                  <h3>Answer Questions</h3>
                  <p>Choose the best option for each question.</p>
                </div>
                <form className="reading-question-list" onSubmit={handleSubmitAnswers}>
                  {READING_TEST.questions.map((question) => (
                    <div key={question.id} className="reading-question-card">
                      <p className="reading-question-title">
                        Q{question.id}. {question.prompt}
                      </p>
                      <div className="reading-option-list">
                        {question.options.map((option) => {
                          const checked = answers[question.id] === option;
                          const showCorrect = isSubmitted && option === question.correctOption;
                          const showWrong = isSubmitted && checked && option !== question.correctOption;

                          return (
                            <label
                              key={option}
                              className={`reading-option-item ${
                                showCorrect ? "reading-option-correct" : showWrong ? "reading-option-wrong" : ""
                              }`}
                            >
                              <input
                                type="radio"
                                name={`reading-q-${question.id}`}
                                value={option}
                                checked={checked}
                                onChange={() => setAnswers((prev) => ({ ...prev, [question.id]: option }))}
                              />
                              <span>{option}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  <div className="reading-action-row">
                    <button type="submit" className="btn btn-primary">
                      Submit Answers
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={handleResetAnswers}>
                      Reset
                    </button>
                  </div>

                  {isSubmitted ? (
                    <div className="reading-score-box">
                      <p className="reading-score-title">
                        Your Score: {correctCount} / {totalQuestions}
                      </p>
                      <p className="reading-score-note">
                        Practice tip: ভুল answer গুলো note করে passage থেকে keyword + synonym match করো।
                      </p>
                    </div>
                  ) : null}
                </form>
              </article>
            </div>
          </div>
        </section>
      </main>

    </>
  );
}
