"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/*
 * Pages seen before signing in (landing, team, sign-in, code entry, terms, privacy) are always light, whatever theme was
 * chosen last, so nothing is hard to read there. Inside the app the saved choice (light or dark) applies again. The
 * switch in the top bar only exists after sign-in, so that is where the choice is made. The first script in the page
 * head does the same thing before the first paint; this keeps it right when moving between pages without a reload.
 */
export const isPublicPath = (p: string) =>
  p === "/" || ["/login", "/verify-otp", "/team", "/terms", "/privacy"].some((x) => p === x || p.startsWith(`${x}/`));

export default function ThemeGate() {
  const path = usePathname() ?? "/";
  useEffect(() => {
    let dark = false;
    try {
      dark = localStorage.getItem("boardprep.theme") === "dark";
    } catch {
      /* no saved choice */
    }
    document.documentElement.dataset.theme = !isPublicPath(path) && dark ? "dark" : "light";
  }, [path]);
  return null;
}
