"use client";

import { useEffect, useRef, useState } from "react";
import GsapNumber from "@/components/GsapNumber";

/*
 * A small badge with a GSAP counting number. The words ("5 day streak") appear on hover and keyboard focus, and on tap for phones,
 * then hide again by themselves.
 */
export default function StatOrb({
  tone,
  value,
  tip,
  children,
  onActivate,
  className = "",
}: {
  tone: "streak" | "xp";
  value: number;
  tip: string;
  children?: React.ReactNode;
  onActivate?: () => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <button
      type="button"
      className={`orb orb-${tone} ${open ? "open" : ""} ${className}`}
      aria-label={tip}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      onClick={() => {
        if (onActivate) {
          onActivate();
          return;
        }
        setOpen(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setOpen(false), 2600);
      }}
    >
      {children}
      <b>
        <GsapNumber to={value} duration={1.2} />
      </b>
      <span className="orb-tip" role="tooltip">
        {tip}
      </span>
    </button>
  );
}
