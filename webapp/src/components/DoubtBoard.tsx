"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "@/components/session";
import ClassNote from "@/components/ClassNote";
import SyncNotice from "@/components/SyncNotice";
import { useClassLevel } from "@/lib/useClassLevel";
import { subjectById, subjects } from "@/data/contentMeta";
import {
  addDoubt,
  DOUBT_MAX,
  DOUBT_MIN,
  loadCachedDoubts,
  loadDoubts,
  removeDoubt,
  type Doubt,
} from "@/lib/doubts";

export default function DoubtBoard() {
  const session = useSession();
  const [classLevel] = useClassLevel();
  const availableSubjects = subjects.filter((s) => s.classLevel === classLevel);

  const [subjectId, setSubjectId] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [list, setList] = useState<Doubt[] | null>(() => loadCachedDoubts(session.userId));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const cached = loadCachedDoubts(session.userId);
    if (cached) setList(cached);

    const fetchDoubts = (forceNetwork = false) => {
      loadDoubts(session.userId, {
        forceNetwork,
        onUpdate: (synced) => {
          if (!cancelled) setList(synced);
        },
      })
        .then((data) => {
          if (!cancelled) setList(data);
        })
        .catch((err) => {
          if (!cancelled && !cached) {
            setError(err instanceof Error ? err.message : "Could not load doubts.");
          }
        });
    };

    fetchDoubts(false);

    const interval = setInterval(() => fetchDoubts(true), 60_000);
    const onFocus = () => {
      if (document.visibilityState === "visible") fetchDoubts(false);
    };
    window.addEventListener("visibilitychange", onFocus);
    return () => {
      cancelled = true;
      clearInterval(interval);
      window.removeEventListener("visibilitychange", onFocus);
    };
  }, [session.userId]);

  const activeSubjectId =
    availableSubjects.find((s) => s.id === subjectId)?.id ??
    availableSubjects[0]?.id ??
    "";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaved(false);

    if (!activeSubjectId) {
      setError("Please select a subject for your class.");
      return;
    }

    const trimmed = text.trim();
    if (trimmed.length < DOUBT_MIN) {
      setError(`Please write at least ${DOUBT_MIN} characters so a teacher can understand your doubt.`);
      return;
    }

    if (trimmed.length > DOUBT_MAX) {
      setError(`Please keep your doubt under ${DOUBT_MAX} characters.`);
      return;
    }

    setBusy(true);
    try {
      const updated = await addDoubt(session.userId, {
        classLevel,
        subjectId: activeSubjectId,
        text: trimmed,
      });
      setList(updated);
      setText("");
      setSaved(true);
      setTimeout(() => setSaved(false), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your doubt. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    if (busy) return;
    try {
      const updated = await removeDoubt(session.userId, id);
      setList(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete that doubt.");
    }
  }

  const visibleDoubts = list ? list.filter((d) => !d.classLevel || d.classLevel === classLevel) : null;
  const doubtCount = visibleDoubts ? visibleDoubts.length : 0;

  return (
    <div className="stack" style={{ maxWidth: 760, margin: "0 auto", width: "100%" }}>
      {/* Page Header */}
      <div>
        <h1 style={{ fontSize: "1.9rem", margin: "0 0 0.4rem" }}>Ask a Doubt</h1>
        <p style={{ margin: 0, color: "var(--ink-muted)", lineHeight: 1.5 }}>
          Record academic doubts, review teacher responses, or discuss concepts with your AI Tutor.
        </p>
        <ClassNote classLevel={classLevel} />
        <SyncNotice what="doubts" />
      </div>

      {/* Post a Doubt Card */}
      <form className="card doubt-form" onSubmit={handleSubmit} noValidate>
        <header className="df-head">
          <span className="df-icon" aria-hidden="true">?</span>
          <div>
            <h2 className="df-title">What are you stuck on?</h2>
            <p className="df-sub">Write it once. Your teacher answers it here. Class {classLevel}.</p>
          </div>
        </header>

        <fieldset className="df-group" disabled={busy}>
          <legend>Subject</legend>
          <div className="df-pills" role="radiogroup" aria-label="Subject">
            {availableSubjects.map((s) => (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={s.id === activeSubjectId}
                className={`df-pill${s.id === activeSubjectId ? " on" : ""}`}
                onClick={() => {
                  setSubjectId(s.id);
                  setError("");
                }}
              >
                {s.name}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="df-group">
          <label htmlFor="doubt-text" className="df-label">Your doubt</label>
          <div className="df-box">
            <textarea
              id="doubt-text"
              className="df-text"
              rows={5}
              value={text}
              maxLength={DOUBT_MAX}
              placeholder="Write the question, then say where you got stuck."
              onChange={(e) => {
                setText(e.target.value);
                setError("");
                setSaved(false);
              }}
              aria-invalid={error ? true : undefined}
              aria-describedby="doubt-help"
              disabled={busy}
            />
            <div className="df-meter" aria-hidden="true">
              <i style={{ width: `${Math.min(100, (text.trim().length / DOUBT_MIN) * 100)}%` }} className={text.trim().length >= DOUBT_MIN ? "ok" : ""} />
            </div>
          </div>
          <div className="df-under" id="doubt-help">
            <span>{text.trim().length >= DOUBT_MIN ? "Looks good." : `Write at least ${DOUBT_MIN} characters.`}</span>
            <span className="df-count" style={{ color: text.length > DOUBT_MAX - 30 ? "var(--orange)" : undefined }}>{text.length} / {DOUBT_MAX}</span>
          </div>
          <div className="df-starters" aria-label="Ways to start">
            {["I do not understand why ", "Please check my steps: ", "How do I solve: "].map((t) => (
              <button key={t} type="button" className="df-chip" onClick={() => setText((cur) => (cur ? cur : t).slice(0, DOUBT_MAX))} disabled={busy || text.length > 0}>
                {t.trim().replace(/:$/, "")}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="df-msg bad" role="alert">{error}</p>}
        {saved && <p className="df-msg good" role="status">Saved. Your doubt is in the list below.</p>}

        <div className="df-actions">
          <button type="submit" className="btn btn-primary df-post" disabled={busy || text.trim().length === 0}>
            {busy ? "Posting..." : "Post doubt"}
          </button>
          {text.trim().length >= DOUBT_MIN && (
            <Link href={`/student/ai-chat?q=${encodeURIComponent(text.trim())}`} className="btn btn-ghost df-ai">
              Ask AI first
            </Link>
          )}
        </div>
      </form>

      {/* Doubts List Section */}
      <section style={{ marginTop: "1rem" }} aria-label="Your Doubts">
        <div className="row-between" style={{ marginBottom: "0.75rem" }}>
          <h2 style={{ fontSize: "1.3rem", margin: 0 }}>
            Your Doubts ({list === null ? "..." : doubtCount})
          </h2>
          {doubtCount > 0 && (
            <span className="muted" style={{ fontSize: "0.85rem" }}>
              {visibleDoubts?.filter((d) => d.status === "answered" || d.status === "resolved").length} answered
            </span>
          )}
        </div>

        {visibleDoubts === null ? (
          <div className="skeleton" style={{ height: 100 }} aria-busy="true" />
        ) : visibleDoubts.length === 0 ? (
          <div className="card" style={{ textAlign: "center", padding: "2rem 1.5rem", color: "var(--ink-muted)" }}>
            <p style={{ margin: 0, fontSize: "0.95rem" }}>
              No doubts recorded yet. Post one whenever you get stuck!
            </p>
          </div>
        ) : (
          <ul className="doubt-list">
            {visibleDoubts.map((d) => {
              const subj = subjectById(d.subjectId);
              const isAnswered = (d.status === "answered" || d.status === "resolved") && Boolean(d.answer);
              const isDiscarded = d.status === "discarded";
              const formattedDate = new Date(d.createdAt).toLocaleDateString([], {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              });

              return (
                <li key={d.id} className="card doubt-card">
                  {/* Doubt Header */}
                  <div className="doubt-header-row">
                    <div className="doubt-badges">
                      <span className="chip">{subj?.name ?? "Subject"}</span>
                      <span className={`badge ${isAnswered ? "badge-answered" : isDiscarded ? "badge-discarded" : "badge-open"}`}>
                        {isAnswered ? "Answered" : isDiscarded ? "Discarded" : "Open"}
                      </span>
                    </div>
                    <span className="muted" style={{ fontSize: "0.82rem" }}>
                      {formattedDate}
                    </span>
                  </div>

                  {/* Doubt Content */}
                  <p className="doubt-body-text">
                    {d.text}
                  </p>

                  {/* Teacher's Answer Box */}
                  {isAnswered && (
                    <div className="teacher-response-box">
                      <div className="teacher-response-header">
                        <span>Teacher&apos;s Answer</span>
                        {d.answeredAt && (
                          <span className="muted" style={{ fontSize: "0.78rem" }}>
                            {new Date(d.answeredAt).toLocaleDateString([], { month: "short", day: "numeric" })}
                          </span>
                        )}
                      </div>
                      <p className="teacher-response-text">{d.answer}</p>
                    </div>
                  )}

                  {/* Discarded Notice */}
                  {isDiscarded && (
                    <div className="teacher-response-box" style={{ background: "var(--surface-sunken)", opacity: 0.85 }}>
                      <div className="teacher-response-header">
                        <span style={{ color: "var(--ink-muted)" }}>Teacher Notice (Discarded)</span>
                      </div>
                      <p className="teacher-response-text" style={{ fontStyle: "italic", color: "var(--ink-muted)" }}>
                        {d.answer || "This doubt was discarded as invalid or spam."}
                      </p>
                    </div>
                  )}

                  {/* Action Bar */}
                  <div className="doubt-footer-row">
                    <Link
                      href={`/student/ai-chat?q=${encodeURIComponent(d.text)}`}
                      className="doubt-link-btn"
                    >
                      Discuss with AI Tutor →
                    </Link>

                    <button
                      type="button"
                      className="btn btn-ghost small"
                      onClick={() => handleDelete(d.id)}
                      title="Delete this doubt"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
