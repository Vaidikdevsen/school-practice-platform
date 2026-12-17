import { isLite, prefersReducedMotion as checkReducedMotion, shouldSkipMotion } from "@/lib/lite";

export const prefersReducedMotion = (): boolean => checkReducedMotion();

type GsapModule = typeof import("gsap");
type ScrollTriggerModule = typeof import("gsap/ScrollTrigger");

let gsapPromise: Promise<{
  gsap: GsapModule["gsap"];
  ScrollTrigger: ScrollTriggerModule["ScrollTrigger"];
}> | null = null;

/**
 * Lazily loads GSAP and ScrollTrigger on demand inside effects/event handlers
 * so GSAP never blocks initial hydration or executes in Lite Mode / Reduced Motion.
 */
export function loadGsap() {
  if (!gsapPromise) {
    gsapPromise = Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([gsapMod, stMod]) => {
        gsapMod.gsap.registerPlugin(stMod.ScrollTrigger);
        return { gsap: gsapMod.gsap, ScrollTrigger: stMod.ScrollTrigger };
      }
    );
  }
  return gsapPromise;
}

type Rule = { selector: string; setup: (el: HTMLElement) => void; seen: WeakSet<Element> };
const rules = new Set<Rule>();
let watcher: MutationObserver | null = null;

const apply = (rule: Rule, root: ParentNode) => {
  const run = (el: Element) => {
    if (rule.seen.has(el)) return;
    rule.seen.add(el);
    rule.setup(el as HTMLElement);
  };
  if (root instanceof Element && root.matches(rule.selector)) run(root);
  root.querySelectorAll(rule.selector).forEach(run);
};

/**
 * Runs `setup` once for every element that matches `selector`, now and whenever React adds a new one later.
 * Bypassed completely when Lite Mode or Reduced Motion is enabled.
 */
export function onAppear(selector: string, setup: (el: HTMLElement) => void): () => void {
  if (typeof document === "undefined" || shouldSkipMotion()) {
    return () => {};
  }
  const rule: Rule = { selector, setup, seen: new WeakSet() };
  rules.add(rule);
  apply(rule, document);
  if (!watcher) {
    watcher = new MutationObserver((records) => {
      for (const r of records) {
        r.addedNodes.forEach((n) => {
          if (n instanceof Element) rules.forEach((rl) => apply(rl, n));
        });
      }
    });
    watcher.observe(document.body, { childList: true, subtree: true });
  }
  return () => {
    rules.delete(rule);
    if (rules.size === 0 && watcher) {
      watcher.disconnect();
      watcher = null;
    }
  };
}

/** GSAP confetti: small coloured pieces fly out of a point and fall away. Used when a test is passed. */
export function burst(x: number, y: number, colors: string[], count = 26) {
  if (typeof document === "undefined" || isLite() || prefersReducedMotion()) return;
  void loadGsap().then(({ gsap }) => {
    for (let i = 0; i < count; i++) {
      const piece = document.createElement("span");
      piece.className = "fx-burst";
      piece.style.background = colors[i % colors.length];
      piece.style.left = `${x}px`;
      piece.style.top = `${y}px`;
      document.body.appendChild(piece);
      const angle = Math.random() * Math.PI * 2;
      const power = 90 + Math.random() * 190;
      gsap
        .timeline({ onComplete: () => piece.remove() })
        .to(piece, {
          x: Math.cos(angle) * power,
          y: Math.sin(angle) * power - 60,
          rotation: Math.random() * 540 - 270,
          duration: 0.7,
          ease: "power3.out",
        })
        .to(piece, { y: "+=160", opacity: 0, duration: 0.8, ease: "power1.in" }, 0.55);
    }
  });
}
