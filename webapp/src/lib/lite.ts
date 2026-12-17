"use client";

import { useEffect, useState } from "react";

/*
 * Lite mode: for older phones and slow connections. A small script in app/layout.tsx sets data-lite on the page before it paints
 * when the device has 4 GB of memory or less, 2 cores or fewer, or "data saver" on. Brave hides the real memory and core count on purpose, so for Brave only "data saver" counts. The student can force it on or off in Profile
 * (saved as boardprep.lite). In lite mode the heavy effects are off: no WebGL folders, no canvas card borders, no animated
 * background or speed lines, no blur. Everything still works.
 */
export const LITE_KEY = "boardprep.lite";

export const isLite = (): boolean =>
  typeof document !== "undefined" && document.documentElement.dataset.lite === "1";

export const prefersReducedMotion = (): boolean =>
  typeof window !== "undefined" &&
  Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

export const shouldSkipMotion = (): boolean => isLite() || prefersReducedMotion();

/** Starts false on the server and on first paint, then reads the real value, so the page never mismatches. */
export function useLite(): boolean {
  const [lite, setLite] = useState(false);
  useEffect(() => setLite(isLite()), []);
  return lite;
}
