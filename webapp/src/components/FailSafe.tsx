"use client";

import Image from "next/image";
import IntroVideo from "@/components/IntroVideo";

/*
 * One friendly screen for everything that can go wrong: no connection, a page that failed to load,
 * a page that does not exist. Plain markup and no network calls, so it still works when things are broken.
 */
export default function FailSafe({
  mascot = "study",
  title,
  message,
  tips,
  code,
  status,
  video = false,
  children,
}: {
  mascot?: "study" | "idea";
  title: string;
  message: string;
  tips?: string[];
  code?: string;
  status?: string;
  /** Play the BoardPrep intro clip instead of the mascot picture. */
  video?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <main className="fs-page">
      <section className="fs-card" role="alert" aria-live="polite">
        <div className={`fs-art${video ? " has-video" : ""}`}>
          {video ? (
            <IntroVideo label="BoardPrep" />
          ) : mascot === "study" ? (
            <Image
              src="/mascot-study-clean.webp"
              width={640}
              height={542}
              sizes="(max-width: 640px) 220px, 320px"
              loading="lazy"
              alt=""
            />
          ) : (
            <Image
              src="/mascot-idea-clean.webp"
              width={263}
              height={520}
              sizes="(max-width: 640px) 140px, 200px"
              loading="lazy"
              alt=""
            />
          )}
        </div>
        <h1 className="fs-title">{title}</h1>
        <p className="fs-text">{message}</p>
        <div className="fs-actions">{children}</div>
        {status !== undefined && <p className="fs-status">{status}</p>}
        {tips && (
          <ul className="fs-tips">
            {tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        )}
        {code && <p className="fs-code">Error code: {code}</p>}
      </section>
    </main>
  );
}
