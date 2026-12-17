"use client";

import { useEffect } from "react";
import { loadGsap } from "@/lib/fx";
import { shouldSkipMotion } from "@/lib/lite";

/*
 * The landing page's moving parts. Everything is subtle on purpose.
 *  - [data-reveal]   sections draw themselves in once, when they scroll into view (CSS does the motion)
 *  - [data-float]    the soft background shapes drift slowly (GSAP, loaded on demand)
 *  - [data-parallax] things move at their own speed while the page scrolls
 *  - [data-tilt]     the class-view card leans a few degrees toward the pointer
 *  - .land-top       gets a thin line under it once the page has scrolled
 * With reduced motion or lite mode the content is simply shown, with no travel.
 */
export default function LandingFx() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".land");
    if (!root) return;
    const skip = shouldSkipMotion();

    // Header line after scrolling
    const top = root.querySelector<HTMLElement>(".land-top");
    const onScroll = () => top?.classList.toggle("scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    // Reveal on scroll (CSS only hides these once this script has switched .fx on)
    const items = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    let io: IntersectionObserver | null = null;
    if (skip || typeof IntersectionObserver === "undefined") {
      items.forEach((el) => el.classList.add("is-in"));
    } else {
      root.classList.add("fx");
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.add("is-in");
              io?.unobserve(e.target);
            }
          });
        },
        { threshold: 0.2, rootMargin: "0px 0px -8% 0px" },
      );
      items.forEach((el) => io?.observe(el));
    }

    let cancelled = false;
    let ctx: { revert: () => void } | null = null;
    if (!skip) {
      void loadGsap().then(({ gsap }) => {
        if (cancelled) return;
        ctx = gsap.context(() => {
          gsap.utils.toArray<HTMLElement>("[data-float]").forEach((el, i) => {
            gsap.to(el, {
              x: i % 2 ? -26 : 22,
              y: i % 2 ? 18 : -20,
              duration: 6 + i * 1.3,
              ease: "sine.inOut",
              yoyo: true,
              repeat: -1,
            });
          });

          gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
            const travel = Number(el.dataset.parallax) || 60;
            gsap.fromTo(
              el,
              { y: -travel / 2 },
              { y: travel / 2, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 0.6 } },
            );
          });

          const tilt = root.querySelector<HTMLElement>("[data-tilt]");
          if (tilt) {
            const rx = gsap.quickTo(tilt, "rotationX", { duration: 0.6, ease: "power3.out" });
            const ry = gsap.quickTo(tilt, "rotationY", { duration: 0.6, ease: "power3.out" });
            gsap.set(tilt, { transformPerspective: 900 });
            tilt.addEventListener("pointermove", (e) => {
              if ((e as PointerEvent).pointerType === "touch") return;
              const r = tilt.getBoundingClientRect();
              ry(((e.clientX - r.left) / r.width - 0.5) * 7);
              rx(-((e.clientY - r.top) / r.height - 0.5) * 7);
            });
            tilt.addEventListener("pointerleave", () => {
              rx(0);
              ry(0);
            });
          }
        });
      });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("scroll", onScroll);
      io?.disconnect();
      ctx?.revert();
      root.classList.remove("fx");
    };
  }, []);

  return null;
}
