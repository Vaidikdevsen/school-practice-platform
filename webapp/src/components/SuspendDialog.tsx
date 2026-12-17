"use client";

import { useEffect, useRef, useState } from "react";
import { cleanReason, MAX_REASON_LENGTH, MIN_REASON_LENGTH } from "@/config/suspension";

/*
 * Asks an admin or teacher to suspend an account, and makes them write the reason (the charges): the student reads
 * it at sign-in. For an account that is already suspended it shows the reason and offers to restore access.
 */
export default function SuspendDialog({
  name,
  suspended,
  reason,
  by,
  busy,
  error,
  onSuspend,
  onRestore,
  onCancel,
}: {
  name: string;
  suspended: boolean;
  reason?: string | null;
  by?: string | null;
  busy: boolean;
  error?: string | null;
  onSuspend: (reason: string) => void;
  onRestore: () => void;
  onCancel: () => void;
}) {
  const [text, setText] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => box.current?.focus(), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onCancel]);

  const valid = cleanReason(text) !== null;
  return (
    <div className="modal-wrap" style={{ zIndex: 1000 }} onMouseDown={(e) => e.target === e.currentTarget && !busy && onCancel()}>
      <form
        className="card modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="susp-title"
        style={{ maxWidth: "30rem" }}
        onSubmit={(e) => {
          e.preventDefault();
          if (busy) return;
          if (suspended) onRestore();
          else if (valid) onSuspend(cleanReason(text) as string);
        }}
      >
        {suspended ? (
          <>
            <h2 id="susp-title" style={{ marginTop: 0 }}>{name} is suspended</h2>
            <p className="muted" style={{ margin: "0 0 0.3rem" }}>The reason they see when they try to sign in:</p>
            <blockquote style={{ margin: "0 0 0.7rem", padding: "0.55rem 0.75rem", borderLeft: "4px solid #e5484d", background: "color-mix(in srgb, var(--ink) 7%, transparent)", borderRadius: "0.4rem", overflowWrap: "anywhere" }}>
              {reason || "No reason was written."}
            </blockquote>
            {by && <p className="muted" style={{ margin: "0 0 0.8rem", fontSize: "0.85rem" }}>Suspended by {by}</p>}
            <p style={{ margin: "0 0 0.9rem" }}>Restoring lets them sign in again and clears their warnings.</p>
          </>
        ) : (
          <>
            <h2 id="susp-title" style={{ marginTop: 0 }}>Suspend {name}?</h2>
            <p style={{ margin: "0 0 0.6rem" }}>
              They will be signed out and cannot sign in until you restore them. <b>Write the reason</b>: they will read it exactly as you type it.
            </p>
            <label className="field" style={{ display: "block", marginBottom: "0.4rem" }}>
              <span className="label">Reason for suspension</span>
              <textarea
                ref={box}
                className="input"
                rows={4}
                maxLength={MAX_REASON_LENGTH}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="For example: Copied answers from another student during the Maths mock test on 12 Dec."
                aria-describedby="susp-count"
                style={{ width: "100%", resize: "vertical" }}
              />
            </label>
            <p id="susp-count" className="muted" style={{ margin: "0 0 0.8rem", fontSize: "0.8rem" }}>
              {text.trim().length < MIN_REASON_LENGTH ? `At least ${MIN_REASON_LENGTH} characters. ` : ""}
              {text.length}/{MAX_REASON_LENGTH}
            </p>
          </>
        )}
        {error && <p className="error" role="alert" style={{ marginTop: 0 }}>{error}</p>}
        <div className="row" style={{ gap: "0.5rem", justifyContent: "flex-end" }}>
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>Cancel</button>
          <button
            type="submit"
            className={suspended ? "btn btn-primary" : "btn"}
            disabled={busy || (!suspended && !valid)}
            style={suspended ? undefined : { background: "#e5484d", color: "#fff", borderColor: "#e5484d" }}
          >
            {busy ? "Saving" : suspended ? "Restore access" : "Suspend account"}
          </button>
        </div>
      </form>
    </div>
  );
}
