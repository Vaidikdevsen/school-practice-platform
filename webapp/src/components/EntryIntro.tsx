"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const KEY = "boardprep.entry";

/*
 * A small popup that plays the BoardPrep owl clip (the BoardPrep intro, sped up, about 4.5 seconds) the first time the site is opened in a
 * browser session, and then the site is there. It cannot be dismissed early, so it is short. It is also left out for people who ask
 * for less motion, in lite mode, and on the offline page. A small script in app/layout.tsx marks those cases before the
 * page paints (data-entry-seen), and a CSS timer in intro-video.css removes it even if scripts never run.
 */
export default function EntryIntro() {
  const [open, setOpen] = useState(true);
  const [closing, setClosing] = useState(false);
  const done = useRef(false);

  const close = useCallback(() => {
    if (done.current) return;
    done.current = true;
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {}
    setClosing(true);
    window.setTimeout(() => setOpen(false), 260);
  }, []);

  useEffect(() => {
    if (document.documentElement.dataset.entrySeen) {
      done.current = true;
      setOpen(false);
      return;
    }
    const limit = window.setTimeout(close, 6000); // safety: never keep the site waiting if the clip stalls
    return () => window.clearTimeout(limit);
  }, [close]);

  if (!open) return null;
  return (
    <div className={`entry-intro${closing ? " is-closing" : ""}`} role="dialog" aria-label="BoardPrep" aria-hidden="true">
      <div className="entry-card">
        <video
          src="/media/entry.mp4"
          poster="/media/entry-poster.jpg"
          autoPlay
          muted
          playsInline
          preload="auto"
          onEnded={close}
          onError={close}
        />
      </div>
    </div>
  );
}
