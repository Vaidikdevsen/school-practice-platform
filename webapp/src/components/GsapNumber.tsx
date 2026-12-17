"use client";

import { useEffect, useRef } from "react";
import { shouldSkipMotion } from "@/lib/lite";
import { loadGsap } from "@/lib/fx";

/* A number that counts up with a GSAP tween, or renders immediately in Lite Mode / Reduced Motion. */
export default function GsapNumber({
  to,
  duration = 1.2,
  suffix = "",
}: {
  to: number;
  duration?: number;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (shouldSkipMotion()) {
      el.textContent = `${to}${suffix}`;
      return;
    }

    let cancelled = false;
    let tween: { kill: () => void } | null = null;

    void loadGsap().then(({ gsap }) => {
      if (cancelled || !ref.current) return;
      const n = { v: 0 };
      tween = gsap.to(n, {
        v: to,
        duration,
        ease: "power2.out",
        onUpdate: () => {
          if (ref.current) {
            ref.current.textContent = `${Math.round(n.v)}${suffix}`;
          }
        },
      });
    });

    return () => {
      cancelled = true;
      tween?.kill();
    };
  }, [to, duration, suffix]);

  return <span ref={ref}>{`${to}${suffix}`}</span>;
}
