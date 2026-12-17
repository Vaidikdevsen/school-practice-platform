"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { isLite, shouldSkipMotion } from "@/lib/lite";

// GSAP and decorative SVG doodles load client-side after initial hydration.
const FxLayer = dynamic(() => import("@/components/FxLayer"), { ssr: false });
const BgDoodles = dynamic(() => import("@/components/BgDoodles"), { ssr: false });

export function LazyBgDoodles() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!isLite()) setShow(true);
  }, []);
  return show ? <BgDoodles /> : null;
}

export default function FxLoader() {
  const [go, setGo] = useState(false);
  useEffect(() => {
    if (shouldSkipMotion()) return;
    const idle = (
      window as unknown as {
        requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
      }
    ).requestIdleCallback;
    const id = idle
      ? idle(() => setGo(true), { timeout: 1500 })
      : window.setTimeout(() => setGo(true), 400);
    return () => {
      if (!idle) clearTimeout(id);
    };
  }, []);
  return go ? <FxLayer /> : null;
}
