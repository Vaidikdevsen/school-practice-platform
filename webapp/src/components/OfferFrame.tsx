"use client";

import { useEffect, useState, type ReactNode } from "react";
import { isLite } from "@/lib/lite";
import StarBorder from "@/components/reactbits/StarBorder/StarBorder";

/* The glow colours as real values. The canvas in StarBorder cannot read var(--x), so we read them
   from the page and read them again whenever the theme switches. */
function useGlow() {
  const [glow, setGlow] = useState({ head: "#ea5a15", tail: "#e9bc8d" });
  useEffect(() => {
    const read = () => {
      const cs = getComputedStyle(document.documentElement);
      setGlow({ head: cs.getPropertyValue("--yellow").trim() || "#ea5a15", tail: cs.getPropertyValue("--sand-tone").trim() || "#e9bc8d" });
    };
    read();
    const watch = new MutationObserver(read);
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => watch.disconnect();
  }, []);
  return glow;
}

/* A ReactBits Star Border frame around a card. A light runs around the card on hover and the card
   rises over the page (see .offer-frame in globals.css). */
export default function OfferFrame({ children }: { children: ReactNode }) {
  const glow = useGlow();
  // A plain frame first. The animated canvas border is added only on screens that can hover and are not in lite mode, so phones skip it.
  const [fancy, setFancy] = useState(false);
  useEffect(() => setFancy(window.matchMedia("(hover: hover)").matches && !isLite()), []);
  if (!fancy) return <div className="star-border offer-frame">{children}</div>;
  return (
    <StarBorder
      as="div"
      className="offer-frame"
      hover="reveal"
      clickPulse={false}
      radius={18}
      thickness={3}
      duration={3.2}
      trailLength={0.45}
      glow={1}
      sparkle
      color={glow.head}
      trailColor={glow.tail}
      backgroundColor="transparent"
      borderColor="transparent"
    >
      {children}
    </StarBorder>
  );
}
