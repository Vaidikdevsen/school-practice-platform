"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import { loadStudentAnnouncements, matchesClassFilter, type Announcement } from "@/lib/announcements";
import { useClassLevel } from "@/lib/useClassLevel";

export const ANNOUNCEMENT_POPUP_KEY = "boardprep.annPopup.";
const MAX_SHOWN = 5;

/*
 * Pops the current announcements up once each time someone signs in (the "seen" mark is kept for this browser tab and is
 * cleared on sign out). Students see the ones for their class. Teachers see all of them. Press Escape, tap outside or tap Got it to close.
 */
export default function AnnouncementPopup({ userId, role }: { userId: string; role: "student" | "teacher" }) {
  const [classLevel] = useClassLevel();
  const [items, setItems] = useState<Announcement[]>([]);
  const [index, setIndex] = useState(0);
  const checked = useRef(false);
  const doneRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (checked.current) return;
    const key = ANNOUNCEMENT_POPUP_KEY + userId;
    try {
      if (sessionStorage.getItem(key)) {
        checked.current = true;
        return;
      }
    } catch {
      /* no storage: show it every time the app opens */
    }
    checked.current = true;
    let alive = true;
    void loadStudentAnnouncements(classLevel)
      .then((list) => {
        if (!alive) return;
        const now = Date.now();
        const live = list
          .filter((a) => a.isActive)
          .filter((a) => !a.expiresAt || new Date(a.expiresAt).getTime() > now)
          .filter((a) => (role === "student" ? matchesClassFilter(a.targetClasses, classLevel) : true))
          .sort(
            (a, b) =>
              Number(b.priority === "urgent") - Number(a.priority === "urgent") ||
              Number(b.isPinned) - Number(a.isPinned) ||
              Date.parse(b.createdAt) - Date.parse(a.createdAt)
          )
          .slice(0, MAX_SHOWN);
        if (live.length === 0) return;
        try {
          sessionStorage.setItem(key, "1");
        } catch {
          /* ignore */
        }
        setItems(live);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [userId, role, classLevel]);

  const open = items.length > 0;
  useEffect(() => {
    if (!open) return;
    doneRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setItems([]);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;
  const a = items[index];
  const last = index >= items.length - 1;
  const urgent = a.priority === "urgent";

  return (
    <div
      className="modal-wrap"
      style={{ zIndex: 1000 }}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) setItems([]);
      }}
    >
      <div className="card modal" role="dialog" aria-modal="true" aria-labelledby="ann-pop-title" style={{ maxWidth: "30rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.6rem" }}>
          <span style={{ color: urgent ? "var(--copper)" : "var(--yellow)", display: "inline-flex" }}>
            <Icon name="megaphone" size={20} />
          </span>
          <strong style={{ flex: 1 }}>{urgent ? "Urgent announcement" : "Announcement"}</strong>
          {items.length > 1 && (
            <span className="muted">
              {index + 1} of {items.length}
            </span>
          )}
        </div>
        <h2 id="ann-pop-title" style={{ fontSize: "1.25rem", margin: "0 0 0.4rem" }}>
          {a.title}
        </h2>
        <p style={{ margin: 0, whiteSpace: "pre-wrap", maxHeight: "50vh", overflowY: "auto" }}>{a.content}</p>
        <p className="muted" style={{ margin: "0.6rem 0 0" }}>
          From {a.authorName}
        </p>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem", marginTop: "1rem" }}>
          {items.length > 1 && !last && (
            <button type="button" className="btn btn-ghost" onClick={() => setItems([])}>
              Skip all
            </button>
          )}
          <button
            ref={doneRef}
            type="button"
            className="btn"
            onClick={() => (last ? setItems([]) : setIndex((i) => i + 1))}
          >
            {last ? "Got it" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}
