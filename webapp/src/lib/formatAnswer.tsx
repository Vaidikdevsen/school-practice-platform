import Link from "next/link";
import type { ReactNode } from "react";

/*
 * Makes an AI answer easy to read as plain text. The model often answers with markdown and LaTeX, such as **bold**, $$2x = 8$$,
 * \frac{8}{2}, and internal navigation links like [Upload Revision Sheets](/teacher/revision).
 * This turns bold into real bold, links into clickable Next.js Links, and writes common maths signs in plain characters.
 */
const plainMath = (s: string) =>
  s
    .replace(/\$\$?([^$]+)\$\$?/g, "$1")
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "($1/$2)")
    .replace(/\\sqrt\{([^{}]+)\}/g, "√($1)")
    .replace(/\\times\b/g, "×")
    .replace(/\\div\b/g, "÷")
    .replace(/\\cdot\b/g, "·")
    .replace(/\\pm\b/g, "±")
    .replace(/\\leq?\b/g, "≤")
    .replace(/\\geq?\b/g, "≥")
    .replace(/\\neq\b/g, "≠")
    .replace(/\\pi\b/g, "π")
    .replace(/\\theta\b/g, "θ")
    .replace(/\\(?:left|right)\b/g, "")
    .replace(/\\(\(|\)|\[|\])/g, "$1")
    .replace(/\^\{?2\}?/g, "²")
    .replace(/\^\{?3\}?/g, "³")
    .replace(/(^|\n)#{1,4}\s+/g, "$1");

export function formatAnswer(raw: string): ReactNode[] {
  const cleaned = plainMath(raw);
  const tokens = cleaned.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(\/[a-zA-Z0-9_\-/?.=&]+\))/g);

  return tokens.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    const linkMatch = /^\[([^\]]+)\]\((\/[a-zA-Z0-9_\-/?.=&]+)\)$/.exec(part);
    if (linkMatch) {
      return (
        <Link key={i} href={linkMatch[2]}>
          {linkMatch[1]}
        </Link>
      );
    }
    return part;
  });
}
