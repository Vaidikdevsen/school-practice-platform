"use client";

import { useEffect, useRef } from "react";
import { shouldSkipMotion } from "@/lib/lite";

/*
 * The hero's block hover. The hero has a faint grid of small squares; the square under the mouse and the four around it
 * light up orange and fade out, leaving a short trail. It lives inside the hero only, lined up with the hero's grid lines.
 * Mouse only. Touch, lite mode and reduced motion get no trail.
 */
export const BLOCK = 28;
const FADE = 0.92;
const AROUND: [number, number, number][] = [
  [0, 0, 1],
  [1, 0, 0.55],
  [-1, 0, 0.55],
  [0, 1, 0.55],
  [0, -1, 0.55],
];

export default function ArcBlocks() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    if (!canvas || !host || shouldSkipMotion()) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const cells = new Map<string, number>(); // "col,row" -> strength 0..1
    let raf = 0;
    let w = 0;
    let h = 0;

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      cells.forEach((v, key) => {
        const [c, r] = key.split(",").map(Number);
        ctx.fillStyle = `rgba(255, 125, 66, ${(v * 0.32).toFixed(3)})`;
        ctx.fillRect(c * BLOCK + 1, r * BLOCK + 1, BLOCK - 1, BLOCK - 1);
        const next = v * FADE;
        if (next < 0.03) cells.delete(key);
        else cells.set(key, next);
      });
      raf = cells.size ? requestAnimationFrame(draw) : 0;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = host.getBoundingClientRect();
      const col = Math.floor((e.clientX - r.left) / BLOCK);
      const row = Math.floor((e.clientY - r.top) / BLOCK);
      for (const [dc, dr, v] of AROUND) {
        const key = `${col + dc},${row + dr}`;
        cells.set(key, Math.max(cells.get(key) ?? 0, v));
      }
      if (!raf) raf = requestAnimationFrame(draw);
    };

    size();
    const ro = new ResizeObserver(size);
    ro.observe(host);
    host.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      host.removeEventListener("pointermove", onMove);
    };
  }, []);

  return <canvas ref={ref} className="arc-blocks" aria-hidden="true" />;
}
