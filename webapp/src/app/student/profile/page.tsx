"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "@/components/session";

import LiteToggle from "@/components/LiteToggle";
import CountUp from "@/components/reactbits/CountUp/CountUp";
import { useClassLevel } from "@/lib/useClassLevel";
import { loadStudentSection } from "@/lib/profile";
import { loadAttempts } from "@/lib/store";
import { averageOf, streakOf, xpOf } from "@/lib/stats";
import type { Attempt } from "@/lib/types";

export default function ProfilePage() {
  const session = useSession();
  const [classLevel] = useClassLevel();
  const [attempts, setAttempts] = useState<Attempt[] | null>(null);
  const [section, setSection] = useState<string>(session.section || "A");

  useEffect(() => {
    setAttempts(loadAttempts(session.userId));
  }, [session.userId]);

  useEffect(() => {
    if (session.section) setSection(session.section);
    let cancelled = false;
    (async () => {
      const liveSection = await loadStudentSection(session.userId);
      if (!cancelled && liveSection) {
        setSection(liveSection);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session.userId, session.section]);

  const average = attempts ? averageOf(attempts) : null;
  const rows: [string, React.ReactNode][] = [
    ["Name", session.displayName],
    ["Email", session.email],
    ["Class", `Class ${classLevel}`],
    ["Section", `Section ${section}`],
    ...(session.regNo ? [["School reg no.", session.regNo] as [string, React.ReactNode]] : []),
    ...(session.admin ? [["Account", "Admin"] as [string, React.ReactNode]] : []),
    ["Tests taken", attempts ? <CountUp key="t" to={attempts.length} duration={1} trigger="load" /> : "..."],
    ["Average score", average === null ? "No tests yet" : <><CountUp key="a" to={average} duration={1} trigger="load" /> percent</>],
    ["Streak", attempts ? <><CountUp key="s" to={streakOf(attempts)} duration={1} trigger="load" /> days</> : "..."],
    ["XP", attempts ? <CountUp key="x" to={xpOf(attempts)} duration={1} trigger="load" /> : "..."],
  ];

  return (
    <div className="stack" style={{ maxWidth: 560 }}>
      <div className="profile-head">
        <Image
          className="profile-avatar"
          src="/avatar-default.webp"
          width={200}
          height={200}
          sizes="64px"
          loading="lazy"
          alt=""
        />
        <div>
          <h1 style={{ fontSize: "1.8rem", margin: 0 }}>Profile</h1>
          <p className="muted" style={{ margin: "0.2rem 0 0" }}>
            Class {classLevel} · Section {section}
          </p>
        </div>
      </div>
      <section className="card tinted a-sand rb-hl" aria-label="Your class and section">
        <p className="label">Your class &amp; section</p>
        <div className="row-between" style={{ marginTop: "0.4rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flexWrap: "wrap" }}>
            <h2 style={{ margin: 0 }}>Class {classLevel}</h2>
            <span className="tag" style={{ fontSize: "0.82rem", padding: "4px 10px", borderRadius: "999px" }}>
              Section {section}
            </span>
          </div>
        </div>
        <p className="muted" style={{ margin: "0.6rem 0 0" }}>
          {attempts === null
            ? "Loading your results"
            : average === null
              ? "Take a test to see your average here."
              : `Average score ${average} percent across ${attempts.length} ${attempts.length === 1 ? "test" : "tests"}`}
        </p>
      </section>
      <section className="card" aria-label="Appearance">
        <LiteToggle />
      </section>
      <ul className="card">
        {rows.map(([k, v]) => (
          <li key={k} className="list-row">
            <span className="muted">{k}</span>
            <strong style={{ color: "var(--ink)" }}>{v}</strong>
          </li>
        ))}
      </ul>
      <p className="muted">Your results are stored in this browser for now.</p>
      <Link href="/student/results" className="btn btn-ghost" style={{ alignSelf: "flex-start" }}>
        See my results
      </Link>
    </div>
  );
}