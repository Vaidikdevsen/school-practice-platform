"use client";

import { useEffect } from "react";
import FailSafe from "@/components/FailSafe";

/* Shown when a page throws while loading or running. "Try again" re-renders the page without losing the browser. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <FailSafe
      mascot="study"
      title="Something did not load properly"
      message="This page ran into a problem. Your answers and progress are safe in this browser. Try again, or go back to Study."
      code={error.digest}
    >
      <button type="button" className="btn btn-primary" onClick={reset}>
        Try again
      </button>
      <a className="btn btn-ghost" href="/student/dashboard">
        Back to Study
      </a>
    </FailSafe>
  );
}
