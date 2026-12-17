"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import "@/styles/study-tools.css";
import { useSession } from "@/components/session";
import { useClassLevel } from "@/lib/useClassLevel";
import ShinyButton from "@/components/ui/shiny-button";
import { useDarkTheme } from "@/components/AiBall";
import type { TutorUserRole } from "@/lib/tutor";

// The same chat as the full page, loaded only when the panel is opened.
const TutorChat = dynamic(() => import("@/components/TutorChat"), { ssr: false });

const MIN = 10;
const MAX = 600;

let counter = 0;

/*
 * Ask AI, from anywhere, without leaving the page. Two helpers sit on every signed-in page:
 *  1. A round button in the corner. Tap it and a smaller copy of the full AI chat opens over the page (same ball, same bar, same history).
 *  2. When the user selects text on the page (a question, a paragraph), a small "Ask AI about this" chip appears next to it.
 *     Tap it and the panel opens and asks that text straight away.
 * Students are study-only; teachers get website help, and admins also get admin-panel guidance within their permissions.
 */
export default function AskAiDock() {
  const path = usePathname() ?? "";
  const session = useSession();
  const [classLevel] = useClassLevel();
  const dark = useDarkTheme();
  const [open, setOpen] = useState(false);
  // text sent from the "Ask AI about this" chip; the id makes the same text count as new each time
  const [pending, setPending] = useState<{ id: number; text: string } | null>(null);
  const [picked, setPicked] = useState<{ text: string; x: number; y: number } | null>(null);
  const chip = useRef<{ range: Range; text: string } | null>(null);

  const isAdmin = session.role === "admin" || Boolean(session.admin);
  const isAdminAssistant = isAdmin && path.startsWith("/admin");
  const isTeacher =
    session.role === "teacher" || (isAdmin && !path.startsWith("/student"));
  const effectiveRole: TutorUserRole = isAdminAssistant
    ? "admin"
    : isTeacher
    ? "teacher"
    : "student";

  const hidden =
    path.startsWith("/student/ai-chat") ||
    path.startsWith("/teacher/ai-chat") ||
    path.startsWith("/student/tests/");

  function ask(raw: string) {
    const q = raw.trim().slice(0, MAX);
    if (!q) return;
    setPicked(null);
    chip.current = null;
    setPending({ id: ++counter, text: q });
    setOpen(true);
  }

  // a chip next to selected text
  useEffect(() => {
    if (hidden) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let frame = 0;

    // keep the chip pinned to the selected text, and hide it once that text scrolls off screen
    const place = () => {
      const pickedRange = chip.current;
      if (!pickedRange) return;
      const { range, text } = pickedRange;
      if (!range.commonAncestorContainer.isConnected) {
        chip.current = null;
        setPicked(null);
        return;
      }
      const r = range.getBoundingClientRect();
      const vv = window.visualViewport;
      const viewTop = vv?.offsetTop ?? 0;
      const viewBottom = viewTop + (vv?.height ?? window.innerHeight);
      if (r.bottom <= viewTop || r.top >= viewBottom) {
        setPicked(null);
        return;
      }
      const x = Math.min(Math.max(r.left + r.width / 2, 80), window.innerWidth - 80);
      const y = r.top < 70 ? r.bottom + 54 : r.top - 10;
      setPicked({ text, x, y: Math.min(y, viewBottom - 8) });
    };

    const check = () => {
      const sel = window.getSelection();
      const value = sel?.toString().replace(/\s+/g, " ").trim() ?? "";
      const anchor = sel?.anchorNode instanceof Element ? sel.anchorNode : sel?.anchorNode?.parentElement;
      if (!sel || sel.rangeCount === 0 || value.length < MIN || value.length > MAX || anchor?.closest("input, textarea, [contenteditable], .ask-dock, .ask-sheet")) {
        chip.current = null;
        setPicked(null);
        return;
      }
      chip.current = { range: sel.getRangeAt(0).cloneRange(), text: value };
      place();
    };
    const later = () => {
      clearTimeout(timer);
      timer = setTimeout(check, 180);
    };
    const follow = () => {
      if (!chip.current) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(place);
    };
    document.addEventListener("selectionchange", later);
    // capture catches scrolling inside inner containers too, not just the page itself
    window.addEventListener("scroll", follow, true);
    window.addEventListener("resize", follow);
    window.visualViewport?.addEventListener("scroll", follow);
    window.visualViewport?.addEventListener("resize", follow);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      document.removeEventListener("selectionchange", later);
      window.removeEventListener("scroll", follow, true);
      window.removeEventListener("resize", follow);
      window.visualViewport?.removeEventListener("scroll", follow);
      window.visualViewport?.removeEventListener("resize", follow);
    };
  }, [hidden]);

  // a new page means a new selection: never carry the chip across a route change
  useEffect(() => {
    chip.current = null;
    setPicked(null);
  }, [path]);

  // the open panel: focus the box, close on Escape, stop the page behind from scrolling
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", esc);
    const appBody = document.querySelector<HTMLElement>(".app-body");
    const beforeAppBodyOverflowY = appBody?.style.overflowY ?? "";
    const before = document.body.style.overflow;
    if (appBody) appBody.style.overflowY = "hidden";
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      if (appBody) appBody.style.overflowY = beforeAppBodyOverflowY;
      document.body.style.overflow = before;
    };
  }, [open]);

  if (hidden) return null;

  return (
    <>
      {picked && !open && (
        <button type="button" className="ask-chip" style={{ left: picked.x, top: picked.y }} onMouseDown={(e) => e.preventDefault()} onClick={() => ask(picked.text)}>
          Ask AI about this
        </button>
      )}

      {open && <div className="ask-scrim" onClick={() => setOpen(false)} aria-hidden="true" />}

      {open && (
        <section className="ask-sheet ask-sheet-chat" role="dialog" aria-modal="true" aria-label="Ask the AI tutor">
          <header className="ask-head slim">
            <Link
              href={isAdminAssistant ? "/teacher/ai-chat?assistant=admin" : isTeacher ? "/teacher/ai-chat" : "/student/ai-chat"}
              className="ask-full"
              onClick={() => setOpen(false)}
            >
              Open full chat
            </Link>
            <button type="button" className="ask-close" aria-label="Close" onClick={() => setOpen(false)}>×</button>
          </header>
          <div className="ask-chatbody">
            <Suspense fallback={null}>
              <TutorChat embedded ask={pending} />
            </Suspense>
          </div>
        </section>
      )}

      {!open && (
        <div className="ask-dock">
          <ShinyButton
            label="Ask AI"
            className="ask-fab-shiny"
            onClick={() => setOpen(true)}
            cornerRadius={999}
            fillColor={dark ? "#000000" : "#ffffff"}
            labelColor={dark ? "#ffffff" : "#1a0a05"}
            icon={
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M10 4l1.8 4.6L16.5 10l-4.7 1.4L10 16l-1.8-4.6L3.5 10l4.7-1.4zM18 14l.9 2.1L21 17l-2.1.9L18 20l-.9-2.1L15 17l2.1-.9z" />
              </svg>
            }
          />
        </div>
      )}
    </>
  );
}
