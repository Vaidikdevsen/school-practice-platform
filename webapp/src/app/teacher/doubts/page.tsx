"use client";

import { useState, useEffect, useCallback } from "react";
import Icon from "@/components/Icon";
import CardDoodle from "@/components/CardDoodle";
import { className, inSel, scopeText, useClassChoice } from "@/components/teacher/teacher";
import { subjectById } from "@/data/contentMeta";
import {
  discardDoubtAction,
  loadAllDoubts,
  loadCachedAllDoubts,
  resolveDoubtAction,
  type Doubt,
} from "@/lib/doubts";
import { supabase, supabaseConfigured } from "@/lib/supabase";

/* Open doubts for the chosen class, oldest first. An answer is saved in this browser until the doubts backend serves teachers. */
export default function DoubtsPage() {
  const { sel } = useClassChoice();
  const [doubts, setDoubts] = useState<Doubt[] | null>(null);
  const [openId, setOpenId] = useState<string>("");
  const [draft, setDraft] = useState<string>("");
  const [discardingId, setDiscardingId] = useState<string>("");
  const [discardReason, setDiscardReason] = useState<string>("");
  const [busy, setBusy] = useState<string>("");
  const [filterTab, setFilterTab] = useState<"pending" | "resolved" | "discarded" | "all">("pending");
  const [statusMessage, setStatusMessage] = useState<string>("");

  const refreshDoubts = useCallback(async (forceNetwork = false) => {
    try {
      const list = await loadAllDoubts({
        forceNetwork,
        onUpdate: (synced) => setDoubts(synced),
      });
      setDoubts(list);
    } catch {
      // keep existing
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const cached = loadCachedAllDoubts();
    if (cached) setDoubts(cached);
    void refreshDoubts(false);

    const interval = setInterval(() => {
      if (!cancelled) void refreshDoubts(true);
    }, 60_000);

    let channel: any = null;
    if (supabaseConfigured) {
      try {
        channel = supabase()
          .channel("teacher-doubts-sync")
          .on("postgres_changes", { event: "*", schema: "public", table: "doubts" }, () => {
            refreshDoubts();
          })
          .subscribe();
      } catch {
        // ignore
      }
    }

    return () => {
      cancelled = true;
      clearInterval(interval);
      if (channel) {
        try {
          supabase().removeChannel(channel);
        } catch {
          // ignore
        }
      }
    };
  }, [refreshDoubts]);

  async function handleResolve(id: string) {
    const answer = draft.trim();
    if (!answer) return;
    setBusy(id);
    try {
      await resolveDoubtAction(id, answer);
      setOpenId("");
      setDraft("");
      setStatusMessage("Doubt resolved and answer sent to student!");
      setTimeout(() => setStatusMessage(""), 4000);
      await refreshDoubts();
    } finally {
      setBusy("");
    }
  }

  async function handleDiscard(id: string) {
    setBusy(id);
    try {
      const reason = discardReason.trim() || "Discarded as invalid or spam";
      await discardDoubtAction(id, reason);
      setDiscardingId("");
      setDiscardReason("");
      setStatusMessage("Doubt discarded.");
      setTimeout(() => setStatusMessage(""), 4000);
      await refreshDoubts();
    } finally {
      setBusy("");
    }
  }

  // Filter doubts by class selection
  const classFiltered = (doubts ?? []).filter((d) => {
    if (!sel || sel === "all") return true;
    if (sel.startsWith("10") || sel === "10" || sel === "c10a" || sel === "c10b") return d.classLevel === 10;
    if (sel.startsWith("12") || sel === "12" || sel === "c12a" || sel === "c12b" || sel === "c12c") return d.classLevel === 12;
    return true;
  });

  const pendingList = classFiltered.filter((d) => d.status === "open" || d.status === "pending");
  const resolvedList = classFiltered.filter((d) => d.status === "resolved" || d.status === "answered");
  const discardedList = classFiltered.filter((d) => d.status === "discarded");

  const displayedList =
    filterTab === "pending"
      ? pendingList
      : filterTab === "resolved"
      ? resolvedList
      : filterTab === "discarded"
      ? discardedList
      : classFiltered;

  const sortedList = [...displayedList].sort((a, b) => {
    const isDoneA = a.status === "resolved" || a.status === "answered" || a.status === "discarded";
    const isDoneB = b.status === "resolved" || b.status === "answered" || b.status === "discarded";
    return Number(isDoneA) - Number(isDoneB) || b.createdAt - a.createdAt;
  });

  function formatTime(createdAt: number) {
    const diffHours = Math.floor((Date.now() - createdAt) / (1000 * 60 * 60));
    if (diffHours < 1) return "just now";
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
    const days = Math.floor(diffHours / 24);
    return `${days} day${days > 1 ? "s" : ""} ago`;
  }

  return (
    <div className="tch-sub-stack">
      <section className="card tinted a-copper has-doodle tch-block">
        <CardDoodle name="pencil" />
        <div className="tch-block-head">
          <span className="offer-ico">
            <Icon name="doubt" size={24} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
              <h2>Student Doubts Management</h2>
              <span className="badge badge-answered" style={{ fontSize: "0.82rem" }}>
                ● Live Sync
              </span>
            </div>
            <p className="muted tch-lead" style={{ margin: "0.2rem 0 0" }}>
              Review, answer, and manage academic doubts from {scopeText(sel)}.
            </p>
          </div>
        </div>

        {statusMessage && (
          <div className="notice" role="status" style={{ background: "var(--surface-sunken)", color: "var(--emerald)", fontWeight: 600, marginBottom: "0.8rem" }}>
            ✓ {statusMessage}
          </div>
        )}

        {/* Filter Tabs: Responsive wrapping and touch friendly */}
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1rem" }} role="tablist" aria-label="Doubt Status Filter">
          <button
            type="button"
            className={`btn ${filterTab === "pending" ? "btn-primary" : "btn-ghost"} small`}
            style={{ flex: "1 1 auto", minHeight: "38px" }}
            onClick={() => setFilterTab("pending")}
          >
            Pending ({pendingList.length})
          </button>
          <button
            type="button"
            className={`btn ${filterTab === "resolved" ? "btn-primary" : "btn-ghost"} small`}
            style={{ flex: "1 1 auto", minHeight: "38px" }}
            onClick={() => setFilterTab("resolved")}
          >
            Resolved ({resolvedList.length})
          </button>
          <button
            type="button"
            className={`btn ${filterTab === "discarded" ? "btn-primary" : "btn-ghost"} small`}
            style={{ flex: "1 1 auto", minHeight: "38px" }}
            onClick={() => setFilterTab("discarded")}
          >
            Discarded ({discardedList.length})
          </button>
          <button
            type="button"
            className={`btn ${filterTab === "all" ? "btn-primary" : "btn-ghost"} small`}
            style={{ flex: "1 1 auto", minHeight: "38px" }}
            onClick={() => setFilterTab("all")}
          >
            All ({classFiltered.length})
          </button>
        </div>

        {doubts === null ? (
          <div className="skeleton" style={{ height: 120 }} aria-busy="true" />
        ) : sortedList.length === 0 ? (
          <div className="card" style={{ textAlign: "center", padding: "2rem", color: "var(--ink-muted)" }}>
            <p style={{ margin: 0, fontSize: "0.95rem" }}>
              {filterTab === "pending"
                ? "All caught up! No pending student doubts for this class."
                : `No doubts in "${filterTab}" status.`}
            </p>
          </div>
        ) : (
          <ul className="tch-list">
            {sortedList.map((d) => {
              const isResolved = d.status === "resolved" || d.status === "answered";
              const isDiscarded = d.status === "discarded";
              const subj = subjectById(d.subjectId);
              const studentName = d.student?.name || (d.student?.email ? d.student.email.split("@")[0] : "Student");

              return (
                <li key={d.id} className="tch-item tch-col" style={{ borderLeft: isResolved ? "4px solid var(--emerald)" : isDiscarded ? "4px solid var(--ink-muted)" : "4px solid var(--orange)" }}>
                  <div className="tch-item-top" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem", flexWrap: "wrap" }}>
                    <div>
                      <b>{studentName}</b>
                      <span className="tch-class" style={{ marginLeft: "0.4rem" }}>
                        Class {d.classLevel} · {subj?.name ?? d.subjectId}
                      </span>
                      <small style={{ display: "block", marginTop: "0.15rem", color: "var(--ink-muted)" }}>
                        Asked {formatTime(d.createdAt)}
                      </small>
                    </div>
                    <span className={`tch-tag ${isResolved ? "ok" : isDiscarded ? "muted" : "low"}`}>
                      {isResolved ? "Resolved" : isDiscarded ? "Discarded" : "Pending"}
                    </span>
                  </div>

                  <p style={{ fontSize: "0.98rem", lineHeight: 1.5, margin: "0.6rem 0", color: "var(--ink)", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                    {d.text}
                  </p>

                  {/* Display Resolved Answer */}
                  {isResolved && d.answer && (
                    <div className="tch-answer" style={{ background: "var(--surface-sunken)", padding: "0.8rem", borderRadius: "8px", margin: "0.5rem 0", width: "100%" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.3rem", flexWrap: "wrap", gap: "0.3rem" }}>
                        <strong>Your Answer:</strong>
                        {d.answeredAt && (
                          <small className="muted">{new Date(d.answeredAt).toLocaleDateString([], { month: "short", day: "numeric" })}</small>
                        )}
                      </div>
                      <p style={{ margin: 0, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{d.answer}</p>
                    </div>
                  )}

                  {/* Display Discard Reason */}
                  {isDiscarded && (
                    <div style={{ background: "var(--surface-sunken)", padding: "0.6rem 0.8rem", borderRadius: "8px", margin: "0.5rem 0", fontSize: "0.88rem", color: "var(--ink-muted)", width: "100%" }}>
                      <strong>Discarded:</strong> {d.answer || "Discarded as invalid or spam"}
                    </div>
                  )}

                  {/* Answer Box Form */}
                  {openId === d.id ? (
                    <div style={{ marginTop: "0.8rem", width: "100%" }}>
                      <label className="tch-label" htmlFor={`ans-${d.id}`}>
                        Write Answer &amp; Mark Resolved
                      </label>
                      <textarea
                        id={`ans-${d.id}`}
                        className="tch-input"
                        rows={4}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder="Write a warm, clear explanation for the student..."
                        style={{ width: "100%", padding: "0.65rem" }}
                      />
                      <div className="tch-actions" style={{ display: "flex", gap: "0.5rem", marginTop: "0.6rem", flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ flex: "1 1 auto", minHeight: "40px" }}
                          onClick={() => {
                            setOpenId("");
                            setDraft("");
                          }}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ flex: "1 1 auto", minHeight: "40px" }}
                          disabled={busy === d.id || !draft.trim()}
                          onClick={() => handleResolve(d.id)}
                        >
                          {busy === d.id ? "Saving..." : "Answer & Resolve"}
                        </button>
                      </div>
                    </div>
                  ) : discardingId === d.id ? (
                    /* Discard Reason Box */
                    <div style={{ marginTop: "0.8rem", padding: "0.8rem", background: "var(--surface-sunken)", borderRadius: "8px", width: "100%" }}>
                      <label htmlFor={`disc-${d.id}`} style={{ display: "block", fontSize: "0.88rem", fontWeight: 600, marginBottom: "0.4rem" }}>
                        Optional reason for discarding:
                      </label>
                      <input
                        id={`disc-${d.id}`}
                        type="text"
                        className="tch-input"
                        value={discardReason}
                        onChange={(e) => setDiscardReason(e.target.value)}
                        placeholder="e.g. Inappropriate language, off-topic, spam, duplicate..."
                        style={{ width: "100%", marginBottom: "0.6rem", padding: "0.55rem" }}
                      />
                      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="btn btn-ghost small"
                          style={{ flex: "1 1 auto", minHeight: "38px" }}
                          onClick={() => {
                            setDiscardingId("");
                            setDiscardReason("");
                          }}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger small"
                          style={{ flex: "1 1 auto", minHeight: "38px", color: "var(--crimson, #e05252)" }}
                          disabled={busy === d.id}
                          onClick={() => handleDiscard(d.id)}
                        >
                          {busy === d.id ? "Discarding..." : "Confirm Discard"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Action Buttons */
                    <div className="tch-actions" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.6rem", flexWrap: "wrap", gap: "0.5rem", width: "100%" }}>
                      <div style={{ display: "flex", gap: "0.5rem", flex: "1 1 auto", flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="btn btn-primary small"
                          style={{ minHeight: "38px" }}
                          onClick={() => {
                            setOpenId(d.id);
                            setDraft(d.answer || "");
                            setDiscardingId("");
                          }}
                        >
                          {isResolved ? "Edit Answer" : "Answer Doubt"}
                        </button>
                      </div>

                      {!isDiscarded && (
                        <button
                          type="button"
                          className="btn btn-ghost small"
                          style={{ color: "var(--orange)", fontSize: "0.82rem", minHeight: "38px" }}
                          onClick={() => {
                            setDiscardingId(d.id);
                            setDiscardReason("");
                            setOpenId("");
                          }}
                        >
                          Discard / Dismiss
                        </button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
