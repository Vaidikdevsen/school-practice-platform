"use client";

import { useEffect, useRef, useState } from "react";

/*
 * The BoardPrep intro clip: it plays by itself, silent and looping, and starts from its poster picture.
 * If the file cannot load (no network and not saved yet) the poster picture stays, and if even that is
 * missing the box is simply hidden so the page around it still looks right.
 */
export default function IntroVideo({ className = "", label = "BoardPrep intro" }: { className?: string; label?: string }) {
  const [failed, setFailed] = useState(false);
  const [still, setStill] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  // People who ask their device for less motion get the picture with a play button instead of a moving clip.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStill(true);
      ref.current?.pause();
    }
  }, []);
  if (failed) return null;
  return (
    <video
      ref={ref}
      controls={still}
      className={`intro-video ${className}`.trim()}
      src="/media/intro.mp4"
      poster="/media/intro-poster.jpg"
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      aria-label={label}
      onError={() => setFailed(true)}
    />
  );
}
