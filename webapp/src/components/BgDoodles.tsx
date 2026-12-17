"use client";

import { useLite } from "@/lib/lite";

/* A faint pattern of hand-drawn study doodles behind every page: books, atoms, bulbs, pencils, a ruler, a beaker and small maths signs.
   One fixed SVG that is drawn once and never animated, so it costs almost nothing. Skipped in lite mode. */
export default function BgDoodles() {
  const lite = useLite();
  if (lite) return null;

  return (
    <svg className="doodles bg-doodles" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="study-doodles" width="440" height="440" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {/* open book */}
            <g transform="translate(26 30) rotate(-8)">
              <path d="M2 6h16q4 0 4 4v22q0-3-4-3H2zM42 6H26q-4 0-4 4v22q0-3 4-3h16z" />
            </g>
            {/* atom */}
            <g transform="translate(250 36)">
              <ellipse cx="22" cy="22" rx="22" ry="8" />
              <ellipse cx="22" cy="22" rx="22" ry="8" transform="rotate(60 22 22)" />
              <ellipse cx="22" cy="22" rx="22" ry="8" transform="rotate(120 22 22)" />
              <circle cx="22" cy="22" r="3" />
            </g>
            {/* light bulb */}
            <g transform="translate(360 150) rotate(10)">
              <path d="M16 30a14 14 0 1 1 14 0v8H16zM18 44h10M20 50h6" />
              <path d="M23 4V0M6 12l-3-3M40 12l3-3" />
            </g>
            {/* pencil */}
            <g transform="translate(70 170) rotate(40)">
              <path d="M0 8h40l8 6-8 6H0zM34 8v12M0 8v12" />
            </g>
            {/* triangle ruler */}
            <g transform="translate(200 190) rotate(-14)">
              <path d="M0 40V0l40 40zM8 32V16M8 32h16M14 32v-4M20 32v-4" />
            </g>
            {/* beaker */}
            <g transform="translate(30 300)">
              <path d="M12 0v16L0 40a4 4 0 0 0 4 6h28a4 4 0 0 0 4-6L24 16V0M8 0h20M6 30h24" />
            </g>
            {/* plus, equals, divide */}
            <g transform="translate(150 320)">
              <path d="M10 0v20M0 10h20" />
            </g>
            <g transform="translate(220 330)">
              <path d="M0 4h26M0 16h26" />
            </g>
            <g transform="translate(290 310) rotate(12)">
              <path d="M0 14h26" />
              <circle cx="13" cy="4" r="2" />
              <circle cx="13" cy="24" r="2" />
            </g>
            {/* sparkles */}
            <g transform="translate(120 60)">
              <path d="M10 0c1 7 3 9 10 10-7 1-9 3-10 10-1-7-3-9-10-10 7-1 9-3 10-10z" />
            </g>
            <g transform="translate(380 300)">
              <path d="M10 0c1 7 3 9 10 10-7 1-9 3-10 10-1-7-3-9-10-10 7-1 9-3 10-10z" />
            </g>
            {/* squiggle and a small graph */}
            <path d="M330 80q10-14 20 0t20 0t20 0" transform="translate(-20 20)" />
            <g transform="translate(120 390)">
              <path d="M0 0v28h40M6 22l10-10 8 6 14-16" />
            </g>
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#study-doodles)" />
    </svg>
  );
}
