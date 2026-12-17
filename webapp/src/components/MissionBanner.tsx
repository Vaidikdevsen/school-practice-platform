"use client";

import { useEffect, useRef } from "react";
import { burst, loadGsap } from "@/lib/fx";
import { shouldSkipMotion } from "@/lib/lite";
import GsapNumber from "@/components/GsapNumber";

/* Result banner: "Well done" at 60 percent or more, "Keep practising" below. */
export default function MissionBanner({ percentage }: { percentage: number }) {
  const root = useRef<HTMLDivElement>(null);
  const pass = percentage >= 60;
  const stars =
    percentage >= 90 ? 5 : percentage >= 75 ? 4 : percentage >= 60 ? 3 : percentage >= 40 ? 2 : 1;

  useEffect(() => {
    const el = root.current;
    if (!el || shouldSkipMotion()) return;
    let cancelled = false;
    let ctx: { revert: () => void } | null = null;
    void loadGsap().then(({ gsap }) => {
      if (cancelled || !root.current) return;
      ctx = gsap.context(() => {
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
        tl.from(".mission-word", {
          x: -60,
          scale: 1.8,
          opacity: 0,
          rotation: -4,
          duration: 0.5,
          ease: "back.out(2)",
        })
          .from(".mission-sub", { y: 10, opacity: 0, duration: 0.35 }, "-=0.1")
          .from(
            ".mission-stars i",
            { scale: 0, rotation: -120, duration: 0.4, stagger: 0.1, ease: "back.out(3)" },
            "-=0.2"
          );
        if (pass && root.current) {
          const r = root.current.getBoundingClientRect();
          tl.call(
            () =>
              burst(r.left + 90, r.top + r.height / 2, [
                "#ea5a15",
                "#e9bc8d",
                "#9db38d",
                "#f6e7d6",
              ]),
            [],
            0.4
          );
        }
      }, root.current);
    });
    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [pass]);

  return (
    <div className={`mission ${pass ? "pass" : "retry"}`} ref={root} role="status">
      <div>
        <p className="mission-word">{pass ? "Well done" : "Keep practising"}</p>
        <p className="mission-sub">
          You scored <strong><GsapNumber to={percentage} suffix=" percent" /></strong>.
          {pass ? " Nice work." : " Revise the weak topics and go again."}
        </p>
      </div>
      <div className="mission-stars" aria-label={`${stars} of 5 stars`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <i key={n} className={n <= stars ? "on" : ""} aria-hidden="true">
            ★
          </i>
        ))}
      </div>
    </div>
  );
}
