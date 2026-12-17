"use client";

import "@/styles/globals.css";
import FailSafe from "@/components/FailSafe";

/* Last safety net: used only if the whole app shell fails, so it brings its own html and body. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <FailSafe
          mascot="study"
          title="BoardPrep could not start"
          message="Something went wrong while opening the app. Your answers and progress are safe in this browser. Try again in a moment."
          code={error.digest}
        >
          <button type="button" className="btn btn-primary" onClick={reset}>
            Try again
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => window.location.reload()}>
            Reload the page
          </button>
        </FailSafe>
      </body>
    </html>
  );
}
