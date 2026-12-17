"use client";

import type { ReactNode } from "react";
import { useLite } from "@/lib/lite";

/* Hand-drawn style doodles that peek out of a box corner. Colour comes from the box's --accent. */
const shapes = {
  book: <path d="M12 30q19-10 38 0v46q-19-10-38 0zM50 30q19-10 38 0v46q-19-10-38 0z" />,
  pencil: (
    <g transform="rotate(-40 50 50)">
      <path d="M38 12h24v58l-12 16-12-16zM38 26h24" />
    </g>
  ),
  atom: (
    <g transform="translate(50 50)">
      <ellipse rx="40" ry="15" />
      <ellipse rx="40" ry="15" transform="rotate(60)" />
      <ellipse rx="40" ry="15" transform="rotate(120)" />
      <circle r="4" />
    </g>
  ),
  bulb: (
    <>
      <circle cx="50" cy="40" r="24" />
      <path d="M40 70h20M42 78h16M45 86h10" />
    </>
  ),
  chart: <path d="M18 86V46M42 86V24M66 86V56M90 86V34M8 90h92" />,
  target: (
    <>
      <circle cx="50" cy="50" r="38" />
      <circle cx="50" cy="50" r="22" />
      <circle cx="50" cy="50" r="5" />
    </>
  ),
  clip: (
    <>
      <rect x="22" y="16" width="56" height="70" rx="8" />
      <path d="M38 16v-7h24v7M36 54l10 10 20-24" />
    </>
  ),
  wave: <path d="M4 62q11-24 22 0t22 0t22 0t22 0" />,
  star: <polygon points="50,15 61,38 86,41 68,59 72,84 50,72 28,84 32,59 14,41 39,38" />,
} satisfies Record<string, ReactNode>;

export type DoodleName = keyof typeof shapes;

export default function CardDoodle({ name }: { name: DoodleName }) {
  const lite = useLite();
  if (lite) return null;

  return (
    <svg
      className="doodle"
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {shapes[name]}
    </svg>
  );
}