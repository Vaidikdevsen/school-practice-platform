"use client";

import { useEffect } from "react";
import { shouldSkipMotion } from "@/lib/lite";

/* Scroll reveals and the floating nav's edge for the landing page. With reduced motion or lite mode everything just shows. */
export default function ArcFx() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".arc");
    if (!root) return;
    const nav = root.querySelector<HTMLElement>(".arc-nav");
    const onScroll = () => nav?.classList.toggle("scrolled", window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const items = Array.from(root.querySelectorAll<HTMLElement>("[data-arc]"));
    let io: IntersectionObserver | null = null;
    if (shouldSkipMotion() || typeof IntersectionObserver === "undefined") {
      items.forEach((el) => el.classList.add("in"));
    } else {
      root.classList.add("fx");
      io = new IntersectionObserver(
        (entries) =>
          entries.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.add("in");
              io?.unobserve(e.target);
            }
          }),
        { threshold: 0.15, rootMargin: "0px 0px -6% 0px" },
      );
      items.forEach((el) => io?.observe(el));
    }
    return () => {
      window.removeEventListener("scroll", onScroll);
      io?.disconnect();
      root.classList.remove("fx");
    };
  }, []);
  return null;
}
