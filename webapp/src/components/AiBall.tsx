"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useLite } from "@/lib/lite";

/* The AI panel's pink crystal ball. Dark theme only; skipped in lite mode, for reduced motion and on phones (it is a WebGL canvas). */
const CrystalizedBall = dynamic(() => import("@/components/reactbits/CrystalizedBall/CrystalizedBall"), { ssr: false });

export const AI_ORANGE = "#FF7D42";

/** true while the dark theme is on (the light theme sets data-theme="light" on the page). */
export function useDarkTheme(): boolean {
  const [dark, setDark] = useState(true);
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setDark(root.dataset.theme !== "light");
    read();
    const watcher = new MutationObserver(read);
    watcher.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => watcher.disconnect();
  }, []);
  return dark;
}

export default function AiBall({ compact = false }: { compact?: boolean }) {
  const dark = useDarkTheme();
  const lite = useLite();
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    const quiet = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setAllowed(!quiet);
  }, []);
  // A slow device (under 40 frames a second while the ball runs) is switched to the still orb for good, and remembered.
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    try {
      if (localStorage.getItem("boardprep.ballSlow") === "1") {
        setSlow(true);
        return;
      }
    } catch {
      /* measure anyway */
    }
    if (lite || !allowed) return;
    let frames = 0;
    let start = 0;
    let raf = 0;
    let bad = 0;
    const tick = (t: number) => {
      if (document.hidden) {
        start = 0;
        frames = 0;
        raf = requestAnimationFrame(tick);
        return;
      }
      if (!start) start = t;
      frames += 1;
      if (t - start >= 1500) {
        const fps = (frames * 1000) / (t - start);
        bad = fps < 40 ? bad + 1 : 0;
        if (bad >= 2) {
          try {
            localStorage.setItem("boardprep.ballSlow", "1");
          } catch {
            /* still switch for this visit */
          }
          setSlow(true);
          return;
        }
        if (bad === 0) return; // fast enough: stop measuring
        start = 0;
        frames = 0;
      }
      raf = requestAnimationFrame(tick);
    };
    const first = setTimeout(() => (raf = requestAnimationFrame(tick)), 2500); // after the ball has started up
    return () => {
      clearTimeout(first);
      cancelAnimationFrame(raf);
    };
  }, [dark, lite, allowed]);

  // Light theme, lite mode, reduced motion and slow devices get a still glowing orb instead of the WebGL ball.
  if (lite || !allowed || slow) return <div className="ai-orb" />;
  return (
    <div className="ai-ball">
      <CrystalizedBall
        preset="ember"
        theme={dark ? "dark" : "light"}
        color={dark ? AI_ORANGE : "#ea5a15"}
        size={compact ? 0.88 : 0.6}
        crackle={0.85}
        fill={0.5}
        particleCount={compact ? 2500 : 5000} /* the preset's 15,000 was heavy for a background effect */
        interactive
        hoverStrength={0.7}
      />
    </div>
  );
}
