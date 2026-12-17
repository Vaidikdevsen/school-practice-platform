"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useSession } from "@/components/session";
import MissionBanner from "@/components/MissionBanner";
import { getAttempt } from "@/lib/store";
import { getCached } from "@/lib/clientCache";
import { REVISION_THRESHOLD } from "@/lib/scoring";
import { questionById, testById } from "@/data/content";
import { fetchResultById, findTestTitleById } from "@/lib/mocks";
import type { Attempt } from "@/lib/types";

const barClass = (pct: number) => (pct >= 75 ? "" : pct >= REVISION_THRESHOLD ? "blue" : "copper");

export default function ResultPage() {
  const attemptId = useParams<{ attemptId: string }>()?.attemptId ?? "";
  const session = useSession();
  const [attempt, setAttempt] = useState<Attempt | null | undefined>(() => {
    if (typeof window === "undefined" || !attemptId) return undefined;
    return getAttempt(session.userId, attemptId) ?? getCached<Attempt>(`results:id:${attemptId}`) ?? undefined;
  });

  useEffect(() => {
    const local = getAttempt(session.userId, attemptId);
    if (local) {
      setAttempt(local);
      return;
    }
    let active = true;
    fetchResultById(attemptId, (synced) => {
      if (active && synced) setAttempt(synced);
    })
      .then((remote) => {
        if (active) setAttempt(remote);
      })
      .catch(() => {
        if (active) setAttempt(null);
      });
    return () => {
      active = false;
    };
  }, [session.userId, attemptId]);

  if (attempt === undefined) {
    return <div className="skeleton" style={{ height: 260 }} aria-busy="true" />;
  }
  if (attempt === null) {
    return (
      <div className="card">
        <h2>Result not found</h2>
        <p className="muted">We could not find this result in this browser.</p>
        <Link href="/student/dashboard" className="btn btn-ghost">
          Back to dashboard
        </Link>
      </div>
    );
  }

  const { result } = attempt;
  const test = testById(attempt.testId);
  const title = attempt.testTitle ?? findTestTitleById(attempt.testId) ?? test?.title ?? "Mock Test";
  const weak = result.topics.filter((t) => t.percentage < REVISION_THRESHOLD);
  const hasShort = result.items.some((i) => i.simulated);

  return (
    <div className="stack">
      <div>
        <p className="label">Result</p>
        <h1 style={{ fontSize: "1.8rem" }}>{title}</h1>
      </div>

      <MissionBanner percentage={result.percentage} />

      <div className="card grid2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))" }}>
        <div>
          <p className="label">Marks</p>
          <h2 style={{ marginBottom: 0 }}>
            {result.earned} of {result.total}
          </h2>
        </div>
        <div>
          <p className="label">Percentage</p>
          <h2 style={{ marginBottom: 0 }}>{result.percentage} percent</h2>
        </div>
        <div>
          <p className="label">Correct / Partial</p>
          <h2 style={{ marginBottom: 0 }}>{result.correct}</h2>
        </div>
        <div>
          <p className="label">Wrong</p>
          <h2 style={{ marginBottom: 0 }}>{result.incorrect}</h2>
        </div>
        <div>
          <p className="label">Unanswered</p>
          <h2 style={{ marginBottom: 0 }}>{result.unanswered}</h2>
        </div>
      </div>

      <div className="grid2">
        <div className="card">
          <p className="label">Topic performance</p>
          <ul className="stack" style={{ gap: "0.75rem" }}>
            {result.topics.map((t) => (
              <li key={t.chapterId}>
                <div className="row-between" style={{ fontSize: "0.9rem" }}>
                  <span>{t.name}</span>
                  <span>
                    {t.earned} of {t.total}, {t.percentage} percent
                  </span>
                </div>
                <div className={`bar ${barClass(t.percentage)}`} style={{ marginTop: 4 }}>
                  <div style={{ width: `${t.percentage}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <p className="label">Suggested revision</p>
          {weak.length === 0 ? (
            <p className="muted">No topic fell below {REVISION_THRESHOLD} percent. Nice work.</p>
          ) : (
            <ul>
              {weak.map((t) => (
                <li key={t.chapterId} className="list-row">
                  <Link href={`/student/revision?chapter=${t.chapterId}`}>{t.name}</Link>
                  <span style={{ color: "var(--copper)" }}>{t.percentage} percent</span>
                </li>
              ))}
            </ul>
          )}
          <p className="muted">Based on this test only. It is a study hint, not a professional assessment.</p>
        </div>
      </div>

      <div className="card">
        <p className="label">Question review</p>
        {hasShort && (
          <p className="notice" style={{ marginBottom: "0.75rem" }}>
            AI Subjective Evaluation: Subjective answers are analyzed against the teacher&apos;s reference answer and awarded marks according to how much of your answer is correct.
          </p>
        )}
        <ul className="stack">
          {result.items.map((item, i) => {
            const q = questionById(item.questionId);
            const qText = item.text ?? q?.text ?? `Question ${i + 1}`;
            const explanation = item.explanation ?? q?.explanation;
            const isPartial = Boolean(item.partial || (item.earned > 0 && item.earned < item.marks));
            const isFull = item.earned >= item.marks && item.marks > 0;

            return (
              <li
                key={item.questionId}
                style={{ borderTop: i ? "1px solid var(--line)" : 0, paddingTop: i ? "1rem" : 0 }}
              >
                <div className="row-between">
                  <span className="muted">
                    Question {i + 1} ({item.simulated ? "Subjective" : "MCQ"}), {item.marks}{" "}
                    {item.marks === 1 ? "mark" : "marks"}
                  </span>
                  <strong
                    style={{
                      color: !item.answered
                        ? "var(--ink-muted)"
                        : isFull
                        ? "var(--emerald)"
                        : isPartial
                        ? "var(--yellow)"
                        : "var(--copper)",
                    }}
                  >
                    {!item.answered
                      ? "Not answered (0)"
                      : isFull
                      ? `Correct, +${item.earned} / ${item.marks}`
                      : isPartial
                      ? `Partially correct, +${item.earned} / ${item.marks}`
                      : `Wrong, 0 / ${item.marks}`}
                  </strong>
                </div>
                <p style={{ color: "var(--ink)", margin: "0.3rem 0" }}>{qText}</p>
                {item.answered && (
                  <p style={{ margin: "0.2rem 0" }}>
                    <strong style={{ color: "var(--ink)" }}>Your answer:</strong> {item.given}
                  </p>
                )}
                <p style={{ margin: "0.2rem 0" }}>
                  <strong style={{ color: "var(--ink)" }}>
                    {item.simulated ? "Teacher's reference answer:" : "Correct answer:"}
                  </strong>{" "}
                  {item.expected}
                </p>
                {explanation && (
                  <p className="muted" style={{ margin: "0.25rem 0 0" }}>
                    {explanation}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
        <Link href="/student/dashboard" className="btn btn-primary">
          Back to dashboard
        </Link>
        <Link href="/student/mock-tests" className="btn btn-ghost">
          Try another test
        </Link>
      </div>
    </div>
  );
}
