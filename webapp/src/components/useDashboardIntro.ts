"use client";

import { useEffect, type RefObject } from "react";
import { shouldSkipMotion } from "@/lib/lite";
import { loadGsap } from "@/lib/fx";

/*
 * A very short slide for the Study screen (no fading, so the page never blanks and then reappears):
 * Dynamically imports GSAP inside useEffect so initial hydration is never blocked.
 * Skipped when Lite Mode or reduced motion is enabled.
 */
export function useDashboardIntro(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el || shouldSkipMotion()) return;

    let cancelled = false;
    let ctx: { revert: () => void } | null = null;

    void loadGsap().then(({ gsap }) => {
      if (cancelled || !root.current || shouldSkipMotion()) return;
      gsap.ticker.lagSmoothing(0);
      ctx = gsap.context(() => {
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
        tl.from(
          ".sd > :not(.sd-head):not(.sd-grid):not(.rb-scroll)",
          { y: 10, duration: 0.3, stagger: 0.04, clearProps: "all" },
          0
        ).from(
          ".sd-offers > *",
          {
            y: 8,
            duration: 0.25,
            stagger: 0.03,
            clearProps: "all",
          },
          "-=0.25"
        );
      }, root.current);
    });

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [root]);
}
