"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/components/session";
import Icon from "@/components/Icon";
import { questionById, subjectById, testMarks } from "@/data/content";
import { scoreAttempt } from "@/lib/scoring";
import { saveAttempt } from "@/lib/store";
import { clearProgress, loadProgress, saveProgress } from "@/lib/progress";
import { getLocalCustomMockById, submitMockTest } from "@/lib/mocks";
import { deadlineOnThisClock, sessionCall, type SessionState } from "@/lib/mockSession";
import { signOutSuspended } from "@/lib/auth";
import { AUTO_SUSPENDED_BY, MAX_MOCK_WARNINGS } from "@/config/suspension";
import type { Question, Test } from "@/lib/types";

const pad = (n: number) => String(n).padStart(2, "0");
const clock = (s: number) => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;

/* Shuffle that moves every question to a different number than it had (used only when the server is unreachable) */
function reshuffled(current: string[]): string[] {
  if (current.length < 2) return [...current];
  for (let attempt = 0; attempt < 60; attempt++) {
    const a = [...current];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    if (a.every((id, i) => id !== current[i])) return a;
  }
  const step = 1 + Math.floor(Math.random() * (current.length - 1));
  return current.map((_, i) => current[(i + step) % current.length]);
}

const canFullscreen = () => typeof document !== "undefined" && Boolean(document.documentElement.requestFullscreen);
const inFullscreen = () => typeof document !== "undefined" && Boolean(document.fullscreenElement);

export default function TestRunner({ test }: { test: Test }) {
  const router = useRouter();
  const session = useSession();
  const localCustom = getLocalCustomMockById(test.id);
  const baseQs =
    test.questions && test.questions.length > 0
      ? test.questions
      : localCustom?.fullQuestions ??
        test.questionIds.map(questionById).filter((q): q is Question => Boolean(q));

  // The order questions are shown in. It starts as the teacher's order and is reshuffled when fullscreen is left.
  const [order, setOrder] = useState<string[] | null>(null);
  const qs = useMemo(() => {
    if (!order) return baseQs;
    const byId = new Map(baseQs.map((q) => [q.id, q]));
    const seen = order.map((id) => byId.get(id)).filter((q): q is Question => Boolean(q));
    return seen.length === baseQs.length ? seen : baseQs;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, baseQs.length, test.id]);

  const shownIds = useRef<string[]>([]);
  shownIds.current = qs.map((x) => x.id);

  const [phase, setPhase] = useState<"intro" | "running">("intro");
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [review, setReview] = useState<Set<string>>(new Set());
  const [endsAt, setEndsAt] = useState(0);
  const [now, setNow] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const done = useRef(false);

  // Fullscreen rules
  const [agreed, setAgreed] = useState(false);
  const [violations, setViolations] = useState(0);
  // Set when the server suspends the account on the last allowed warning.
  const [suspendedReason, setSuspendedReason] = useState<string | null>(null);
  const [outOfFullscreen, setOutOfFullscreen] = useState(false);
  const [noFullscreenNote, setNoFullscreenNote] = useState(false);
  const enforce = useRef(false); // true once the test is running in fullscreen
  const finishing = useRef(false); // true while submitting, so leaving fullscreen is not a violation
  const serverSide = useRef(false); // true when the server owns the order, warnings and deadline

  const leaveFullscreen = useCallback(() => {
    finishing.current = true;
    if (inFullscreen()) void document.exitFullscreen().catch(() => undefined);
  }, []);

  const answersRef = useRef(answers);
  answersRef.current = answers;

  useEffect(() => {
    const saved = loadProgress(session.userId);
    if (saved && saved.testId === test.id && saved.endsAt > Date.now()) {
      setAnswers(saved.answers);
      setReview(new Set(saved.review));
      if (saved.order) setOrder(saved.order);
      setViolations(saved.violations ?? 0);
      // A refresh leaves fullscreen: ask them to come back before they can see the questions.
      if (canFullscreen()) {
        enforce.current = true;
        setOutOfFullscreen(true);
      }
      setIndex(Math.max(0, Math.min(saved.index, Math.max(0, qs.length - 1))));
      setEndsAt(saved.endsAt);
      setNow(Date.now());
      setPhase("running");
      // The server's copy of the order, warnings and deadline replaces anything kept in this browser.
      void sessionCall(test.id, "start").then((s) => s && applyServer(s));
    } else {
      setPhase("intro");
    }
  }, [session.userId, test.id, qs.length]);

  function applyServer(s: SessionState) {
    serverSide.current = true;
    setOrder(s.order);
    setViolations(s.violations);
    setEndsAt(deadlineOnThisClock(s));
    if (s.suspended) {
      // Stop everything: no more timer, no auto-submit, and leave full screen so the message can be read.
      done.current = true;
      finishing.current = true;
      leaveFullscreen();
      setSuspendedReason(s.suspended.reason);
    }
  }

  function leaveAfterSuspension() {
    signOutSuspended({ suspended: true, reason: suspendedReason, by: AUTO_SUSPENDED_BY, at: new Date().toISOString() });
    router.replace("/login");
  }

  const submit = useCallback(async () => {
    if (done.current || submitting) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const attempt = await submitMockTest(test.id, answersRef.current);
      done.current = true;
      saveAttempt(session.userId, {
        ...attempt,
        testTitle: attempt.testTitle ?? test.title,
        classLevel: attempt.classLevel ?? test.classLevel,
      });
      clearProgress(session.userId);
      leaveFullscreen();
      router.replace(`/student/results/${attempt.id}`);
    } catch (err: any) {
      console.error("Submission failed:", err);
      setSubmitting(false);
      setSubmitError(err.message || "Failed to submit test to the server.");
    }
  }, [router, session.userId, test.id, test.title, test.classLevel, submitting, leaveFullscreen]);

  useEffect(() => {
    if (phase !== "running") return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase === "running" && endsAt > 0 && now >= endsAt) submit();
  }, [phase, endsAt, now, submit]);

  useEffect(() => {
    if (phase !== "running" || done.current || endsAt === 0) return;
    saveProgress(session.userId, {
      testId: test.id,
      answers,
      review: [...review],
      index,
      endsAt,
      order: order ?? undefined,
      violations,
    });
  }, [phase, answers, review, index, endsAt, session.userId, test.id, order, violations]);

  // Leaving fullscreen during the test: reshuffle the questions, count a warning, and block the page until they return.
  useEffect(() => {
    if (phase !== "running") return;
    const onChange = () => {
      if (inFullscreen()) {
        setOutOfFullscreen(false);
        return;
      }
      if (!enforce.current || finishing.current || done.current) return;
      setOutOfFullscreen(true); // hide the questions at once; the server decides the new order
      const localShuffle = () => {
        setOrder(reshuffled(shownIds.current));
        setViolations((v) => v + 1);
      };
      if (!serverSide.current) {
        localShuffle();
        return;
      }
      void sessionCall(test.id, "violation").then((s) => (s ? applyServer(s) : localShuffle()));
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, baseQs.length]);

  // Leaving the page for any reason closes fullscreen too.
  useEffect(() => {
    finishing.current = false; // a remount (React dev double-mount) must not leave the check switched off
    return () => leaveFullscreen();
  }, [leaveFullscreen]);

  function returnToFullscreen() {
    void document.documentElement.requestFullscreen().catch(() => undefined);
  }

  async function start() {
    if (canFullscreen()) {
      try {
        // Some browsers never answer the request: do not leave the student stuck on the rules screen.
        await Promise.race([
          document.documentElement.requestFullscreen(),
          new Promise((_, reject) => setTimeout(() => reject(new Error("fullscreen timed out")), 2000)),
        ]);
        if (inFullscreen()) enforce.current = true;
        else setNoFullscreenNote(true);
      } catch {
        setNoFullscreenNote(true);
      }
    } else {
      setNoFullscreenNote(true);
    }
    const server = await sessionCall(test.id, "start");
    if (server) {
      applyServer(server);
    } else {
      setEndsAt(Date.now() + test.durationMinutes * 60_000);
    }
    setNow(Date.now());
    setPhase("running");
  }

  const subject = test.subjectName ?? subjectById(test.subjectId)?.name;
  const mcqCount = qs.filter((q) => q.type === "mcq").length;
  const subjCount = qs.filter((q) => q.type === "short-answer").length;

  if (phase === "intro") {
    return (
      <div className="card" style={{ maxWidth: 560 }}>
        <p className="label">
          Class {test.classLevel} (All sections), {subject}
        </p>
        <h1 style={{ fontSize: "1.8rem" }}>{test.title}</h1>
        <ul style={{ margin: "1rem 0" }}>
          <li>
            {qs.length} {qs.length === 1 ? "question" : "questions"}
            {mcqCount > 0 && subjCount > 0
              ? ` (${mcqCount} MCQ, ${subjCount} Subjective)`
              : subjCount > 0
              ? ` (${subjCount} Subjective)`
              : ` (${mcqCount} MCQ)`}
          </li>
          <li>{test.totalMarks ?? testMarks(test)} marks total</li>
          <li>{test.durationMinutes} minutes timer</li>
          {subjCount > 0 && (
            <li>Subjective answers are analyzed by AI and awarded marks based on accuracy</li>
          )}
        </ul>
        <div className="tr-rules" role="note">
          <h2>
            <Icon name="danger" size={20} /> Rules for this test
          </h2>
          <ul>
            <li>The test opens in <b>full screen</b>. Stay in full screen until you submit.</li>
            <li>
              If you leave full screen (Esc, a keyboard shortcut or switching windows), the <b>questions are
              reshuffled</b> and a <b>danger warning</b> is added to your test.
            </li>
            <li>
              <b>{MAX_MOCK_WARNINGS} warnings and your account is suspended automatically.</b> You would not be able to
              sign in until your teacher or the school restores it.
            </li>
            <li>The timer does <b>not</b> pause while you are out of full screen.</li>
            <li>Your answers are saved as you go. The test submits by itself when the time is up.</li>
          </ul>
          <label className="tr-agree">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span>I have read the rules and I am ready to start.</span>
          </label>
        </div>
        <button className="btn btn-primary" onClick={() => void start()} disabled={!agreed}>
          Start test in full screen
        </button>
      </div>
    );
  }

  const q = qs[index];
  const remaining = Math.max(0, Math.ceil((endsAt - now) / 1000));

  if (suspendedReason !== null) {
    return (
      <div className="tr-suspended" role="alertdialog" aria-modal="true" aria-labelledby="tr-susp-title">
        <div className="tr-suspended-card">
          <h1 id="tr-susp-title">Your account has been suspended</h1>
          <p>
            You received <b>{MAX_MOCK_WARNINGS} warnings</b> in this mock test, so BoardPrep suspended your account automatically.
          </p>
          <blockquote>{suspendedReason}</blockquote>
          <p className="muted">Your test was not submitted. Please speak to your class teacher or the school office to have your account restored.</p>
          <button type="button" className="btn btn-primary" onClick={leaveAfterSuspension}>
            OK
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="stack">
      {violations === MAX_MOCK_WARNINGS - 1 && (
        <p className="tr-last-warning" role="alert">
          Last warning: if you leave full screen once more, your account will be suspended.
        </p>
      )}
      {submitError && (
        <div className="card" style={{ borderColor: "var(--copper)", background: "rgba(239, 68, 68, 0.05)" }}>
          <strong style={{ color: "var(--copper)" }}>Submission Error:</strong>
          <p style={{ margin: "0.25rem 0 0.5rem" }}>{submitError}</p>
          <div className="row" style={{ gap: "0.5rem" }}>
            <button className="btn btn-primary" onClick={submit} disabled={submitting}>
              {submitting ? "Retrying..." : "Retry Submission"}
            </button>
            <button
              className="btn btn-ghost"
              onClick={() => {
                const scoringQs = localCustom?.fullQuestions ?? qs;
                const result = scoreAttempt(scoringQs, answersRef.current);
                const id = `a${Date.now()}`;
                saveAttempt(session.userId, {
                  id,
                  testId: test.id,
                  testTitle: test.title,
                  classLevel: test.classLevel,
                  answers: answersRef.current,
                  result,
                  submittedAt: new Date().toISOString(),
                });
                clearProgress(session.userId);
                leaveFullscreen();
                router.replace(`/student/results/${id}`);
              }}
            >
              Evaluate &amp; save locally
            </button>
          </div>
        </div>
      )}

      <div className="row-between card" style={{ padding: "0.75rem 1rem" }}>
        <span>
          Question {index + 1} of {qs.length}
        </span>
        <span className="row" style={{ gap: "0.75rem" }}>
          {violations > 0 && (
            <span
              className="tr-danger"
              role="status"
              title={`You left full screen ${violations} ${violations === 1 ? "time" : "times"}`}
              aria-label={`${violations} full screen warnings`}
            >
              <Icon name="danger" size={16} />
              {violations}/{MAX_MOCK_WARNINGS}
            </span>
          )}
          <strong>{clock(remaining)}</strong>
        </span>
      </div>

      {noFullscreenNote && (
        <p className="muted" style={{ margin: 0, fontSize: "0.85rem" }}>
          Full screen could not be started on this browser, so the full-screen rule is not enforced here.
        </p>
      )}

      {!outOfFullscreen && (
        <nav className="tr-pal" aria-label="Question numbers">
          {qs.map((item, i) => {
            const a = answers[item.id];
            const answered = Boolean(a && a.trim() !== "");
            return (
              <button
                key={i}
                type="button"
                className={`tr-pal-n${i === index ? " is-current" : ""}${answered ? " is-answered" : ""}`}
                aria-current={i === index ? "true" : undefined}
                aria-label={`Question ${i + 1}${answered ? ", answered" : ""}`}
                onClick={() => setIndex(i)}
              >
                {i + 1}
              </button>
            );
          })}
        </nav>
      )}

      {q && !outOfFullscreen && (
        <div className="card">
          <div className="row-between" style={{ marginBottom: "0.5rem", fontSize: "0.85rem" }}>
            <span className="muted">
              {q.type === "short-answer" ? "Subjective Question (AI Evaluated)" : "Multiple Choice (MCQ)"}
            </span>
            <strong>
              {q.marks} {q.marks === 1 ? "mark" : "marks"}
            </strong>
          </div>
          <p style={{ fontSize: "1.1rem", fontWeight: 500 }}>{q.text}</p>
          {q.type === "mcq" && q.options && q.options.length > 0 && (
            <div className="stack" style={{ gap: "0.5rem", marginTop: "1rem" }}>
              {q.options.map((opt: string, optIdx: number) => (
                <label key={optIdx} className="row" style={{ gap: "0.5rem", cursor: "pointer" }}>
                  <input
                    type="radio"
                    name={`q-${q.id}`}
                    checked={answers[q.id] === String(optIdx) || answers[q.id] === opt}
                    onChange={() => setAnswers({ ...answers, [q.id]: String(optIdx) })}
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          )}
          {q.type === "short-answer" && (
            <div style={{ marginTop: "1rem" }}>
              <textarea
                className="input"
                rows={4}
                style={{ width: "100%" }}
                placeholder="Type your subjective answer here..."
                value={answers[q.id] ?? ""}
                onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
              />
              <small className="muted" style={{ display: "block", marginTop: "0.35rem" }}>
                AI will analyze how much of your answer is correct compared to the teacher&apos;s answer and award marks out of {q.marks}.
              </small>
            </div>
          )}
        </div>
      )}

      <div className="row-between">
        <button
          className="btn btn-ghost"
          disabled={index === 0}
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
        >
          Previous
        </button>
        {index < qs.length - 1 ? (
          <button
            className="btn btn-primary"
            onClick={() => setIndex((i) => Math.min(qs.length - 1, i + 1))}
          >
            Next
          </button>
        ) : (
          <button
            className="btn btn-primary"
            disabled={submitting}
            onClick={() => setConfirming(true)}
          >
            {submitting ? "Evaluating & Submitting..." : "Submit test"}
          </button>
        )}
      </div>

      {outOfFullscreen && (
        <div className="modal-wrap tr-fs-wrap" role="alertdialog" aria-modal="true" aria-labelledby="tr-fs-title">
          <div className="card tr-fs-card">
            <span className="tr-fs-ico" aria-hidden="true">
              <Icon name="danger" size={34} />
            </span>
            <h2 id="tr-fs-title">{violations > 0 ? "You left full screen" : "Return to full screen"}</h2>
            {violations > 0 ? (
              <p>
                Your questions were <b>reshuffled</b> and a danger warning was added. This is warning{" "}
                <b>{violations}</b>. The timer is still running.
              </p>
            ) : (
              <p>This test runs in full screen. Go back to full screen to continue. The timer is still running.</p>
            )}
            <button className="btn btn-primary" onClick={returnToFullscreen}>
              Return to full screen
            </button>
          </div>
        </div>
      )}

      {confirming && (
        <div className="modal-wrap" role="dialog" aria-modal="true">
          <div className="card" style={{ maxWidth: 440 }}>
            <h2>Submit this test?</h2>
            <p className="muted">
              You have answered {Object.values(answers).filter((v) => v && v.trim() !== "").length} of {qs.length} questions.
            </p>
            <div className="row" style={{ gap: "0.5rem", marginTop: "1rem" }}>
              <button className="btn btn-primary" onClick={submit} disabled={submitting}>
                {submitting ? "Evaluating with AI..." : "Yes, submit"}
              </button>
              <button className="btn btn-ghost" onClick={() => setConfirming(false)} disabled={submitting}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}