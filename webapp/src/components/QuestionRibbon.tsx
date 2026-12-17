"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import StarBorder from "@/components/reactbits/StarBorder/StarBorder";
import {
  getCachedStudentQotd,
  getTodayDateString,
  loadStudentQotd,
  submitQotdAnswer,
  type QotdEvaluationResult,
  type QotdQuestion,
} from "@/lib/qotd";

type SavedAnswer = {
  answer: string;
  isCorrect: boolean;
  accuracyPercent?: number;
  feedback?: string;
  correctAnswer?: string;
  explanation?: string | null;
};

/* The title is real text, so every letter (including the Q) is always correct and readable. */
function Title() {
  let n = 0;
  return (
    <span className="ribbon-title" aria-hidden="true">
      {"Question of the day".split(" ").map((word, w) => (
        <span className="ribbon-word" key={w}>
          {word.split("").map((ch, k) => (
            <span
              key={k}
              className={`ribbon-letter${w === 0 && k === 0 ? " big" : ""}`}
              style={{ "--i": n++ } as React.CSSProperties}
            >
              {ch}
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}

export default function QuestionRibbon({ userId, classLevel }: { userId: string; classLevel: 10 | 12 }) {
  const todayStr = getTodayDateString();
  const [questions, setQuestions] = useState<QotdQuestion[]>(() => getCachedStudentQotd(classLevel, todayStr) ?? []);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState<boolean>(() => getCachedStudentQotd(classLevel, todayStr) === null);

  // Form input for the currently active question
  const [studentAnswer, setStudentAnswer] = useState("");
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState("");

  // Map of saved responses by question ID for today
  const [savedMap, setSavedMap] = useState<Record<string, SavedAnswer>>({});

  const wrap = useRef<HTMLDivElement>(null);
  const storageKey = `boardprep.qotd.${userId}.${todayStr}`;

  // 1. Load saved answers from localStorage for today
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        const cleaned: Record<string, SavedAnswer> = {};
        for (const [k, v] of Object.entries(parsed)) {
          const item = v as SavedAnswer;
          if (
            item &&
            item.correctAnswer !== "Please review with your teacher." &&
            item.explanation !== "Check the study materials in your dashboard for related concepts."
          ) {
            cleaned[k] = item;
          }
        }
        setSavedMap(cleaned);
      } else {
        setSavedMap({});
      }
    } catch {
      setSavedMap({});
    }
  }, [storageKey]);

  // 2. Fetch today's questions for this student's class level (cached first, then background sync)
  useEffect(() => {
    let active = true;
    const cached = getCachedStudentQotd(classLevel, todayStr);
    if (cached) {
      setQuestions(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    loadStudentQotd(classLevel, todayStr, (synced) => {
      if (active) {
        setQuestions(synced);
        setLoading(false);
      }
    }).then((list) => {
      if (!active) return;
      setQuestions(list);
      setSelectedIdx(0);
      setLoading(false);
    });
    // If the server is slow or unreachable, stop the spinner and show the notice instead of waiting forever.
    const giveUp = window.setTimeout(() => {
      if (active) setLoading(false);
    }, 8000);
    return () => {
      active = false;
      window.clearTimeout(giveUp);
    };
  }, [classLevel, todayStr]);

  // 3. Update input field when selected question changes
  const currentQ = questions[selectedIdx];
  const currentSaved = currentQ ? savedMap[currentQ.id] : undefined;

  useEffect(() => {
    setError("");
    if (currentSaved) {
      setStudentAnswer(currentSaved.answer);
    } else {
      setStudentAnswer("");
    }
  }, [selectedIdx, currentQ?.id, currentSaved]);

  // 4. Click outside & Escape listeners to close pop
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Handlers
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!currentQ) return;
    if (!studentAnswer.trim()) {
      setError(currentQ.options && currentQ.options.length > 0 ? "Select an option first." : "Type your answer first.");
      return;
    }

    setEvaluating(true);
    setError("");

    try {
      const result: QotdEvaluationResult = await submitQotdAnswer(currentQ.id, studentAnswer.trim());
      const nextSaved: SavedAnswer = {
        answer: studentAnswer.trim(),
        isCorrect: result.isCorrect,
        accuracyPercent: result.accuracyPercent,
        feedback: result.feedback,
        correctAnswer: result.correctAnswer,
        explanation: result.explanation,
      };

      const updated = { ...savedMap, [currentQ.id]: nextSaved };
      setSavedMap(updated);
      try {
        localStorage.setItem(storageKey, JSON.stringify(updated));
      } catch {
        /* storage full or private mode */
      }
    } catch {
      setError("Failed to check answer. Please try again.");
    } finally {
      setEvaluating(false);
    }
  }

  function handleRetry() {
    if (!currentQ) return;
    const copy = { ...savedMap };
    delete copy[currentQ.id];
    setSavedMap(copy);
    setStudentAnswer("");
    try {
      localStorage.setItem(storageKey, JSON.stringify(copy));
    } catch {
      /* ignore */
    }
  }

  if (loading) {
    return (
      <div className="ribbon-wrap">
        <div className="ribbon" role="status" aria-live="polite">
          <Image className="ribbon-mascot bulb" src="/mascot-idea-clean.webp" width={263} height={520} sizes="(max-width: 560px) 72px, 112px" priority alt="" />
          <span className="ribbon-main">
            <Title />
            <span className="ribbon-sub">Loading questions of the day...</span>
          </span>
        </div>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="ribbon-wrap">
        <div className="ribbon" role="note">
          <Image className="ribbon-mascot bulb" src="/mascot-idea-clean.webp" width={263} height={520} sizes="(max-width: 560px) 72px, 112px" priority alt="" />
          <span className="ribbon-main">
            <Title />
            <span className="ribbon-sub">No question of the day yet for Class {classLevel}. Your teacher has not posted one today, so check back later.</span>
          </span>
        </div>
      </div>
    );
  }

  const answeredCount = questions.filter((q) => savedMap[q.id] !== undefined).length;
  const allDone = answeredCount === questions.length && questions.length > 0;
  const isCurrentMCQ = Boolean(currentQ && Array.isArray(currentQ.options) && currentQ.options.length > 0);

  return (
    <div ref={wrap} className={`ribbon-wrap ${open ? "open" : ""}`}>
      <div
        className="ribbon"
        role="group"
        aria-label={`Question of the day, ${questions.length} questions available`}
      >
        <Image className="ribbon-mascot bulb" src="/mascot-idea-clean.webp" width={263} height={520} sizes="(max-width: 560px) 72px, 112px" priority alt="" />

        <span className="ribbon-main">
          <span className="ribbon-top">
            <span className="ribbon-badge">
              <i aria-hidden="true" />
              {allDone
                ? "All Done Today"
                : answeredCount > 0
                ? `${answeredCount} of ${questions.length} Completed`
                : "Today"}
            </span>
            <Title />
          </span>

          <span className="ribbon-meta" style={{ flexWrap: "wrap", gap: "0.45rem", alignItems: "center" }}>
            <span className="meta-chip">Class {classLevel}</span>
            {questions.map((q, idx) => {
              const done = Boolean(savedMap[q.id]);
              return (
                <button
                  key={q.id}
                  type="button"
                  style={{
                    background:
                      selectedIdx === idx
                        ? "var(--yellow)"
                        : done
                        ? "color-mix(in srgb, var(--cream) 35%, transparent)"
                        : "color-mix(in srgb, var(--cream) 16%, transparent)",
                    color: selectedIdx === idx ? "var(--navy-deep)" : "var(--cream)",
                    border: "none",
                    borderRadius: "999px",
                    padding: "2px 10px",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.3rem",
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedIdx(idx);
                    setOpen(true);
                  }}
                >
                  <span>{q.subject}</span>
                  {done && <span style={{ fontSize: "0.85rem", color: selectedIdx === idx ? "var(--navy-deep)" : "var(--yellow)" }}>✓</span>}
                </button>
              );
            })}
          </span>
        </span>

        <button
          type="button"
          className="ribbon-cta-btn"
          aria-expanded={open}
          aria-controls="qotd-box"
          aria-label={allDone ? "Review your answers" : "Answer today's questions"}
          onClick={() => setOpen((o) => !o)}
        >
          <StarBorder
            as="span"
            className="ribbon-cta"
            aria-hidden="true"
            color="var(--cream)"
            trailColor="var(--yellow)"
            duration={4}
            thickness={2}
            radius={999}
            backgroundColor="var(--yellow)"
            textColor="var(--navy-deep)"
          >
            {allDone ? "Review" : answeredCount > 0 ? "Continue" : "Answer"}
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </StarBorder>
        </button>
      </div>

      <p className="ribbon-hint">
        {questions.length > 1
          ? `Tap any subject or Answer to practice all ${questions.length} questions of the day.`
          : "Tap Answer to open today's question."}
      </p>

      {/* POPUP BOX */}
      {open && currentQ && (
        <div
          id="qotd-box"
          className="ribbon-pop"
          role="dialog"
          aria-label="Question of the day"
          style={{ width: "min(560px, 100%)", maxHeight: "88vh", overflowY: "auto" }}
        >
          <Image className="pop-mascot" src="/mascot-idea-head-clean.webp" width={263} height={244} sizes="86px" loading="lazy" alt="" />

          {/* Subject Switcher Tabs */}
          {questions.length > 1 && (
            <div
              style={{
                display: "flex",
                gap: "0.4rem",
                overflowX: "auto",
                paddingBottom: "0.6rem",
                marginBottom: "0.8rem",
                borderBottom: "1px solid color-mix(in srgb, var(--cream) 18%, transparent)",
              }}
            >
              {questions.map((q, idx) => {
                const done = Boolean(savedMap[q.id]);
                const isSelected = selectedIdx === idx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    style={{
                      flex: "none",
                      padding: "4px 12px",
                      borderRadius: "999px",
                      fontSize: "0.75rem",
                      fontWeight: 800,
                      cursor: "pointer",
                      border: isSelected ? "1.5px solid var(--yellow)" : "1px solid color-mix(in srgb, var(--cream) 25%, transparent)",
                      background: isSelected
                        ? "var(--yellow)"
                        : done
                        ? "color-mix(in srgb, var(--cream) 22%, transparent)"
                        : "color-mix(in srgb, var(--navy-deep) 60%, transparent)",
                      color: isSelected ? "var(--navy-deep)" : "var(--cream)",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.35rem",
                    }}
                    onClick={() => setSelectedIdx(idx)}
                  >
                    <span>{q.subject}</span>
                    {done && <span>✓</span>}
                  </button>
                );
              })}
            </div>
          )}

          {/* Question Header Chip */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: "0.6rem" }}>
            <p className="pop-chip" style={{ margin: 0 }}>
              {currentQ.subject} · Class {currentQ.class_level}
            </p>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--yellow)" }}>
              {isCurrentMCQ ? "Multiple Choice" : "AI Evaluated"}
            </span>
          </div>

          {/* Question Text */}
          <p className="pop-q" style={{ whiteSpace: "pre-wrap" }}>
            {currentQ.question_text}
          </p>

          <form onSubmit={handleSubmit} noValidate>
            {/* MCQ Options Mode */}
            {isCurrentMCQ ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem", marginBottom: "1rem" }}>
                {currentQ.options!.map((opt, i) => {
                  const letter = String.fromCharCode(65 + i);
                  const isSelected = studentAnswer === opt || studentAnswer === letter;
                  const isAnswered = currentSaved !== undefined;
                  const isCorrectChoice =
                    isAnswered &&
                    currentSaved.correctAnswer &&
                    (opt.trim().toLowerCase() === currentSaved.correctAnswer.trim().toLowerCase() ||
                      letter.toLowerCase() === currentSaved.correctAnswer.trim().toLowerCase());

                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={isAnswered}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.75rem",
                        padding: "0.75rem 1rem",
                        borderRadius: "14px",
                        textAlign: "left",
                        font: "inherit",
                        fontSize: "0.95rem",
                        fontWeight: 600,
                        cursor: isAnswered ? "default" : "pointer",
                        transition: "all 0.18s ease",
                        border: isCorrectChoice
                          ? "2px solid #4ade80"
                          : isAnswered && isSelected && !currentSaved.isCorrect
                          ? "2px solid #f87171"
                          : isSelected
                          ? "2px solid var(--yellow)"
                          : "1px solid color-mix(in srgb, var(--cream) 25%, transparent)",
                        background: isCorrectChoice
                          ? "color-mix(in srgb, #4ade80 25%, transparent)"
                          : isAnswered && isSelected && !currentSaved.isCorrect
                          ? "color-mix(in srgb, #f87171 25%, transparent)"
                          : isSelected
                          ? "color-mix(in srgb, var(--yellow) 22%, transparent)"
                          : "color-mix(in srgb, var(--cream) 8%, transparent)",
                        color: "var(--cream)",
                      }}
                      onClick={() => {
                        if (!isAnswered) {
                          setStudentAnswer(opt);
                          setError("");
                        }
                      }}
                    >
                      <span
                        style={{
                          width: "26px",
                          height: "26px",
                          borderRadius: "50%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "0.82rem",
                          fontWeight: 800,
                          background: isSelected ? "var(--yellow)" : "color-mix(in srgb, var(--cream) 20%, transparent)",
                          color: isSelected ? "var(--navy-deep)" : "var(--cream)",
                          flex: "none",
                        }}
                      >
                        {letter}
                      </span>
                      <span style={{ flex: "1 1 auto", minWidth: 0, wordBreak: "break-word" }}>{opt}</span>
                      {isCorrectChoice && (
                        <span style={{ fontSize: "0.8rem", fontWeight: 800, color: "#4ade80", flexShrink: 0 }}>✓ Correct</span>
                      )}
                      {isAnswered && isSelected && !currentSaved.isCorrect && (
                        <span style={{ fontSize: "0.8rem", fontWeight: 800, color: "#f87171", flexShrink: 0 }}>✕ Your Pick</span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              /* Subjective / Conceptual Answer Mode */
              <label className="field" style={{ marginBottom: "0.85rem", display: "block" }}>
                <span className="sr-only">Your answer</span>
                <textarea
                  className="textarea pop-input"
                  placeholder="Type your answer or explanation here..."
                  value={studentAnswer}
                  readOnly={currentSaved !== undefined || evaluating}
                  rows={4}
                  onChange={(e) => {
                    setStudentAnswer(e.target.value);
                    setError("");
                  }}
                  aria-invalid={error ? true : undefined}
                />
              </label>
            )}

            {error && (
              <p className="error" role="alert" style={{ margin: "0 0 0.8rem", color: "var(--yellow)" }}>
                {error}
              </p>
            )}

            {currentSaved === undefined ? (
              <button className="pop-btn" type="submit" disabled={evaluating}>
                {evaluating ? (
                  <span>Checking with AI...</span>
                ) : isCurrentMCQ ? (
                  "Submit Answer"
                ) : (
                  "Check with AI"
                )}
              </button>
            ) : (
              /* Answered Result View with Teacher Explanation & Feedback */
              <div role="status" className={`pop-result ${currentSaved.isCorrect ? "good" : "try"}`} style={{ marginTop: "0.5rem" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", marginBottom: "0.65rem" }}>
                  <span
                    style={{
                      fontSize: "0.98rem",
                      fontWeight: 800,
                      color: currentSaved.isCorrect ? "var(--yellow)" : "var(--orange)",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.35rem",
                    }}
                  >
                    {currentSaved.isCorrect ? "✓ Well Done!" : "Keep Practicing"}
                  </span>
                  {typeof currentSaved.accuracyPercent === "number" && (
                    <span
                      style={{
                        padding: "3px 10px",
                        borderRadius: "999px",
                        fontSize: "0.78rem",
                        fontWeight: 800,
                        background: currentSaved.isCorrect ? "var(--yellow)" : "var(--orange)",
                        color: "var(--navy-deep)",
                      }}
                    >
                      {currentSaved.accuracyPercent}% Match
                    </span>
                  )}
                </div>

                {currentSaved.feedback && (
                  <p style={{ margin: "0 0 0.85rem", fontSize: "0.93rem", lineHeight: 1.5, color: "var(--cream)" }}>
                    {currentSaved.feedback}
                  </p>
                )}

                {currentSaved.explanation && (
                  <div
                    style={{
                      margin: "0 0 0.85rem",
                      padding: "0.75rem 0.95rem",
                      borderRadius: "12px",
                      background: "color-mix(in srgb, var(--cream) 12%, transparent)",
                      border: "1px solid color-mix(in srgb, var(--cream) 20%, transparent)",
                      fontSize: "0.9rem",
                      lineHeight: 1.5,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.35rem",
                        color: "var(--yellow)",
                        fontWeight: 800,
                        marginBottom: "0.3rem",
                        fontSize: "0.82rem",
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                      }}
                    >
                      <span>💡</span> Teacher's Explanation
                    </div>
                    <div style={{ color: "var(--cream)", whiteSpace: "pre-wrap" }}>
                      {currentSaved.explanation}
                    </div>
                  </div>
                )}

                <div style={{ display: "flex", gap: "0.6rem", marginTop: "0.8rem", flexWrap: "wrap" }}>
                  <button className="pop-btn ghost" type="button" style={{ flex: 1 }} onClick={handleRetry}>
                    Try Again
                  </button>
                  {selectedIdx < questions.length - 1 && (
                    <button
                      className="pop-btn"
                      type="button"
                      style={{ flex: 1.3 }}
                      onClick={() => setSelectedIdx((curr) => curr + 1)}
                    >
                      Next Subject →
                    </button>
                  )}
                </div>
              </div>
            )}
          </form>

          {/* Quick Subject Navigation if multiple */}
          {questions.length > 1 && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginTop: "1rem",
                paddingTop: "0.75rem",
                borderTop: "1px solid color-mix(in srgb, var(--cream) 15%, transparent)",
                fontSize: "0.82rem",
              }}
            >
              <button
                type="button"
                className="pop-nav-btn"
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--cream)",
                  cursor: selectedIdx > 0 ? "pointer" : "default",
                  opacity: selectedIdx > 0 ? 0.9 : 0.4,
                  fontWeight: 700,
                  fontSize: "inherit",
                  padding: "4px 2px",
                }}
                disabled={selectedIdx === 0}
                onClick={() => setSelectedIdx((i) => Math.max(0, i - 1))}
              >
                <span className="nav-long">← Previous Subject</span>
                <span className="nav-short">← Prev</span>
              </button>
              <span className="muted pop-nav-indicator">
                <span className="nav-long">Question {selectedIdx + 1} of {questions.length}</span>
                <span className="nav-short">{selectedIdx + 1} / {questions.length}</span>
              </span>
              <button
                type="button"
                className="pop-nav-btn"
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--cream)",
                  cursor: selectedIdx < questions.length - 1 ? "pointer" : "default",
                  opacity: selectedIdx < questions.length - 1 ? 0.9 : 0.4,
                  fontWeight: 700,
                  fontSize: "inherit",
                  padding: "4px 2px",
                }}
                disabled={selectedIdx === questions.length - 1}
                onClick={() => setSelectedIdx((i) => Math.min(questions.length - 1, i + 1))}
              >
                <span className="nav-long">Next Subject →</span>
                <span className="nav-short">Next →</span>
              </button>
            </div>
          )}

          <p className="pop-touch">Tap outside this box, or press Escape, to close.</p>
        </div>
      )}
    </div>
  );
}
