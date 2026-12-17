"use client";

import { useEffect, useState } from "react";
import SquishSwitch from "@/components/reactbits/SquishSwitch/SquishSwitch";

const KEY = "boardprep.theme";

/* Light is the default on a first visit. The choice is remembered in this browser. ReactBits Squish Switch. */
export default function ThemeToggle() {
  const [light, setLight] = useState(false);

  useEffect(() => {
    setLight(document.documentElement.dataset.theme === "light");
  }, []);

  function change(next: boolean) {
    const nextTheme = next ? "light" : "dark";
    const changed = document.documentElement.dataset.theme !== nextTheme;
    setLight(next);
    document.documentElement.dataset.theme = nextTheme;
    if (changed) document.dispatchEvent(new Event("boardprep:theme-change"));
    try {
      localStorage.setItem(KEY, nextTheme);
    } catch {
      /* the choice just is not remembered */
    }
  }

  return (
    <span
      className="theme-switch"
      title={light ? "Light theme" : "Dark theme"}
      onClick={(e) => {
        if (e.target === e.currentTarget) change(!light);
      }}
    >
      <SquishSwitch
        checked={light}
        onChange={change}
        ariaLabel="Light theme"
        trackColor="color-mix(in srgb, var(--ink) 24%, transparent)"
        trackOnColor="var(--yellow)"
        thumbColor="var(--cream)"
        thumbOnColor="var(--navy-deep)"
        width={52}
        height={30}
      />
    </span>
  );
}