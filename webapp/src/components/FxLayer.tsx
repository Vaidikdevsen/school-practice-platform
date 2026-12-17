"use client";

import { useEffect } from "react";
import { loadGsap, onAppear, prefersReducedMotion } from "@/lib/fx";
import { isLite, shouldSkipMotion } from "@/lib/lite";

/*
 * The GSAP effects that are shared by the whole app, in one place.
 * Nothing runs when Lite Mode or reduced motion is enabled.
 */
export default function FxLayer() {
  useEffect(() => {
    if (shouldSkipMotion() || prefersReducedMotion() || isLite()) return;

    let cancelled = false;
    let cleanupFn: (() => void) | null = null;

    void loadGsap().then(({ gsap, ScrollTrigger }) => {
      if (cancelled || shouldSkipMotion()) return;

      const stops: (() => void)[] = [];
      const canHover = window.matchMedia("(hover: hover)").matches;
      const lite = isLite();

      // #2 section headings slide in as they scroll into view
      stops.push(
        onAppear(".sd h2, .tch h2, .pf-title", (el) => {
          gsap.from(el, {
            x: -28,
            opacity: 0,
            duration: 0.6,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 92%", once: true },
          });
        })
      );

      // #7 the mascot floats and sways
      stops.push(
        onAppear(".ribbon > .ribbon-mascot", (el) => {
          if (lite) return;
          gsap.to(el, { y: -7, rotation: 2.5, duration: 1.7, yoyo: true, repeat: -1, ease: "sine.inOut" });
        })
      );

      // #6 the streak flame flickers
      stops.push(
        onAppear(".orb-streak svg", (el) => {
          if (lite) return;
          gsap
            .timeline({ repeat: -1, repeatDelay: 0.3 })
            .set(el, { transformOrigin: "50% 90%" })
            .to(el, { scale: 1.14, rotation: -5, duration: 0.35, ease: "sine.inOut" })
            .to(el, { scale: 0.95, rotation: 4, duration: 0.45, ease: "sine.inOut" })
            .to(el, { scale: 1, rotation: 0, duration: 0.3, ease: "sine.out" });
        })
      );

      // #9 the question popup springs open
      stops.push(
        onAppear(".ribbon-pop", (el) => {
          gsap.from(el, { y: -12, opacity: 0, duration: 0.28, ease: "power2.out", clearProps: "all" });
        })
      );

      // #13 progress bars fill from the left when they appear
      stops.push(
        onAppear(".bar > div", (el) => {
          gsap.from(el, {
            scaleX: 0,
            transformOrigin: "left center",
            duration: 0.9,
            delay: 0.25,
            ease: "power3.out",
            clearProps: "transform",
          });
        })
      );

      // #16 chat bubbles pop in
      stops.push(
        onAppear(".bubble", (el) => {
          gsap.from(el, {
            y: 14,
            scale: 0.92,
            opacity: 0,
            duration: 0.35,
            ease: "back.out(1.7)",
            clearProps: "opacity,transform",
          });
        })
      );

      // #17 the account menu opens with a spring
      stops.push(
        onAppear(".menu", (el) => {
          gsap.from(el, {
            scale: 0.9,
            y: -8,
            opacity: 0,
            transformOrigin: "top right",
            duration: 0.24,
            ease: "power2.out",
            clearProps: "opacity,transform",
          });
        })
      );

      // #18 the last-minute timer pulses
      stops.push(
        onAppear(".timer.low", (el) => {
          if (lite) return;
          gsap.to(el, { scale: 1.08, duration: 0.5, yoyo: true, repeat: -1, ease: "sine.inOut" });
        })
      );

      // #19 the sign-in card rises in, #20 an error shakes once
      stops.push(
        onAppear(".auth-card", (el) => {
          gsap.from(el, {
            y: 30,
            scale: 0.96,
            opacity: 0,
            duration: 0.7,
            ease: "power3.out",
            clearProps: "opacity,transform",
          });
        })
      );
      stops.push(
        onAppear(".error", (el) => {
          gsap.fromTo(
            el,
            { x: -9 },
            { x: 0, duration: 0.55, ease: "elastic.out(1, 0.3)", clearProps: "transform" }
          );
        })
      );

      // #21 paper folders rise in one after another
      stops.push(
        onAppear(".pf-cell", (el) => {
          const i = Array.from(el.parentElement?.children ?? []).indexOf(el);
          gsap.from(el, {
            y: 36,
            opacity: 0,
            duration: 0.6,
            delay: i * 0.08,
            ease: "power3.out",
            clearProps: "opacity,transform",
          });
        })
      );

      // #11 the top bar gains a shadow once the page is scrolled
      let bar: HTMLElement | null = null;
      const st = ScrollTrigger.create({
        id: "topbar",
        start: 8,
        end: "max",
        onToggle: (self) => {
          if (lite) return;
          bar = bar ?? document.querySelector<HTMLElement>(".topbar");
          if (bar) {
            gsap.to(bar, {
              boxShadow: self.isActive ? "0 12px 26px -16px rgba(0,0,0,0.55)" : "0 0 0 rgba(0,0,0,0)",
              duration: 0.3,
            });
          }
        },
      });

      // #3 cards tilt toward the pointer (devices that can hover only)
      let tilted: HTMLElement | null = null;
      const reset = () => {
        if (tilted) gsap.to(tilted, { rotationX: 0, rotationY: 0, duration: 0.4, ease: "power2.out" });
        tilted = null;
      };
      const onMove = (e: PointerEvent) => {
        const frame = (e.target as Element | null)?.closest(".offer-frame");
        const box = frame?.querySelector<HTMLElement>(".rb-box") ?? null;
        if (box !== tilted) reset();
        if (!frame || !box) return;
        const r = frame.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        tilted = box;
        gsap.to(box, {
          rotationY: px * 10,
          rotationX: -py * 10,
          transformPerspective: 700,
          duration: 0.3,
          ease: "power2.out",
          overwrite: "auto",
        });
      };
      if (canHover && !lite) document.addEventListener("pointermove", onMove);

      cleanupFn = () => {
        stops.forEach((s) => s());
        st.kill();
        document.removeEventListener("pointermove", onMove);
      };
    });

    return () => {
      cancelled = true;
      cleanupFn?.();
    };
  }, []);

  return null;
}
