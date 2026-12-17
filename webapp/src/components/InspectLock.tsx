"use client";

import { useEffect } from "react";

/*
 * A deterrent, not real protection. A browser has to receive the page to show it, so a determined person can always read
 * what the browser receives. What keeps the school safe is that no secret ever reaches the browser: the service-role key,
 * the admin key, the AI key and the database password stay on the server (see docs/security.md). The two values the
 * browser does need (the Supabase address and the public "anon" key) are designed to be public and are protected by
 * row-level security in the database.
 *
 * What this does on the live site (never on localhost, so development is not in the way):
 *   1. turns off right-click and the usual shortcuts (F12, Ctrl/Cmd + Shift + I, J, C, K, Ctrl + U, Cmd + Option + I, J, C, U);
 *   2. quiets console.log / debug / info so nothing useful is printed;
 *   3. notices when developer tools are open (window size gap, or a `debugger` pause that takes time) and covers the
 *      page with a notice until they are closed.
 * Typing fields keep their right-click menu so paste still works. Set NEXT_PUBLIC_ALLOW_INSPECT=1 at build time to turn it off.
 */
const isEditable = (el: EventTarget | null) => {
  const node = el as HTMLElement | null;
  if (!node || !node.closest) return false;
  return Boolean(node.closest("input, textarea, select, [contenteditable='true']"));
};

const OVERLAY_ID = "boardprep-devtools-notice";

function showNotice() {
  if (document.getElementById(OVERLAY_ID)) return;
  const box = document.createElement("div");
  box.id = OVERLAY_ID;
  box.setAttribute("role", "alertdialog");
  box.style.cssText =
    "position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;" +
    "background:#fffaf2;color:#3b2a1d;font:600 18px/1.5 system-ui,sans-serif;text-align:center;padding:2rem";
  box.textContent = "Developer tools are not allowed on BoardPrep. Please close them to continue.";
  document.body.appendChild(box);
}

function hideNotice() {
  document.getElementById(OVERLAY_ID)?.remove();
}

export default function InspectLock() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_ALLOW_INSPECT === "1") return;
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host.endsWith(".localhost")) return;

    const onMenu = (e: MouseEvent) => {
      if (!isEditable(e.target)) e.preventDefault();
    };
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const cmdOrCtrl = e.ctrlKey || e.metaKey;
      const blocked =
        e.key === "F12" ||
        (cmdOrCtrl && e.shiftKey && ["i", "j", "c", "k", "e"].includes(k)) ||
        (e.ctrlKey && !e.shiftKey && k === "u") ||
        (e.metaKey && e.altKey && ["i", "j", "c", "u"].includes(k));
      if (blocked) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    document.addEventListener("contextmenu", onMenu);
    document.addEventListener("keydown", onKey, true);

    // Keep the console quiet in production. Errors and warnings stay, so real problems are still reported.
    const noop = () => undefined;
    console.log = noop;
    console.debug = noop;
    console.info = noop;

    // Developer-tools detection. Desktop only: phones show on-screen keyboards and toolbars that change the window size.
    const desktop = window.matchMedia("(pointer: fine)").matches;
    let open = false;
    const mark = (next: boolean) => {
      if (next === open) return;
      open = next;
      if (open) showNotice();
      else hideNotice();
    };
    const sizeGap = () => {
      const w = window.outerWidth - window.innerWidth;
      const h = window.outerHeight - window.innerHeight;
      return w > 200 || h > 260;
    };
    const timer = window.setInterval(() => {
      if (!desktop) return;
      // A `debugger` statement does nothing when the tools are closed and pauses the page when they are open.
      const t0 = performance.now();
      // eslint-disable-next-line no-debugger
      debugger;
      const paused = performance.now() - t0 > 120;
      mark(paused || sizeGap());
    }, 1000);

    return () => {
      document.removeEventListener("contextmenu", onMenu);
      document.removeEventListener("keydown", onKey, true);
      window.clearInterval(timer);
      hideNotice();
    };
  }, []);

  return null;
}
