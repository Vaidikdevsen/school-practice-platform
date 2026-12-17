"use client";

import { useEffect, useRef, useState } from "react";
import GsapNumber from "@/components/GsapNumber";
import type { LeaderEntry } from "@/functions/leaderboard";
import Icon from "@/components/Icon";
import { apiCall } from "@/lib/apiAuth";
import type { LeaderboardData } from "@/functions/leaderboard";

/*
 * Two dark "cutouts" in the top bar for students:
 *  - the streak card: a flame, "7 days", "streak". The flame turns orange once today's 15 minutes are done.
 *  - the rank stepper: [up] [your rank] [down]. Up opens a list with how many people are above you and the nearest of them,
 *    down the same for below. You are in both lists. This is the only leaderboard students see.
 *
 * The streak grows by one for every day the student spends at least 15 minutes on the platform. This component also does the
 * counting: while the page is visible and the student is actually using it (touched or typed within the last minute), it adds up
 * the seconds and reports them to the server a little at a time. The flame turns orange once today's 15 minutes are done.
 */
const IDLE_MS = 60_000;
const REPORT_EVERY = 30; // seconds

export default function TopStats() {
  const [data, setData] = useState<LeaderboardData | null>(null);
  const [today, setToday] = useState(0); // seconds spent today, including those not yet reported
  const todayRef = useRef(0);
  const unsent = useRef(0);
  const lastInput = useRef(Date.now());
  const countedAtLoad = useRef(false);
  const tracking = useRef(true);
  const [pop, setPop] = useState<"up" | "down" | null>(null);
  const stepRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    apiCall<LeaderboardData>("/api/leaderboard", undefined, { forceNetwork: true })
      .then((d) => {
        if (!alive || !d) return;
        setData(d);
        todayRef.current = Math.max(todayRef.current, d.todaySeconds);
        countedAtLoad.current = d.todaySeconds >= d.goalSeconds;
        setToday(todayRef.current);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const touch = () => {
      lastInput.current = Date.now();
    };
    const flush = async () => {
      const seconds = unsent.current;
      if (seconds <= 0 || !tracking.current) return;
      unsent.current = 0;
      try {
        const r = await apiCall<{ todaySeconds: number }>("/api/activity/time", undefined, { method: "POST", body: { seconds } });
        if (r && typeof r.todaySeconds === "number" && r.todaySeconds > todayRef.current) {
          todayRef.current = r.todaySeconds;
          setToday(r.todaySeconds);
        }
      } catch {
        tracking.current = false; // study time is not set up on the server yet, so the older streak rule stays in charge
      }
    };
    const tick = window.setInterval(() => {
      if (document.visibilityState !== "visible" || Date.now() - lastInput.current > IDLE_MS) return;
      unsent.current += 1;
      todayRef.current += 1;
      if (todayRef.current % 5 === 0) setToday(todayRef.current);
      if (unsent.current >= REPORT_EVERY) void flush();
    }, 1000);
    const hide = () => {
      if (document.visibilityState === "hidden") void flush();
    };
    const events = ["pointerdown", "pointermove", "keydown", "scroll", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.clearInterval(tick);
      events.forEach((e) => window.removeEventListener(e, touch));
      document.removeEventListener("visibilitychange", hide);
      void flush();
    };
  }, []);

  // close the people list on a tap outside or Escape
  useEffect(() => {
    if (!pop) return;
    const out = (e: PointerEvent) => {
      if (!stepRef.current?.contains(e.target as Node)) setPop(null);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setPop(null);
    document.addEventListener("pointerdown", out);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", out);
      document.removeEventListener("keydown", esc);
    };
  }, [pop]);

  const goal = data?.goalSeconds ?? 900;
  const done = today >= goal;
  const base = data?.me?.streak ?? 0;
  // The server's streak already includes today if the goal was reached before this page opened; otherwise add today as soon as it is reached.
  const streak = base + (!countedAtLoad.current && done && tracking.current ? 1 : 0);
  const board = data?.classBoard ?? [];
  const classSize = data?.classSize ?? 0;
  const found = board.findIndex((e) => e.isMe);
  // Someone with no activity yet is not on the board: show them just after the last ranked student.
  const me: LeaderEntry | null = data
    ? found >= 0
      ? board[found]
      : { rank: classSize + 1, id: "me", name: "You", points: 0, avg: 0, streak, attempts: 0, activeDays: 0, section: data.section, isMe: true }
    : null;
  const meIdx = found >= 0 ? found : board.length;
  const aboveCount = meIdx;
  const belowCount = found >= 0 ? Math.max(0, classSize - meIdx - 1) : 0;
  const above = board.slice(Math.max(0, meIdx - 5), meIdx);
  const below = found >= 0 ? board.slice(meIdx + 1, meIdx + 6) : [];
  const rank = me?.rank ?? 0;
  const mins = Math.min(Math.floor(today / 60), Math.floor(goal / 60));
  const tip = done ? `${streak} day streak. Today counted.` : `${streak} day streak. ${mins} of ${Math.floor(goal / 60)} minutes today`;
  const list: LeaderEntry[] = pop === "up" ? above : below;
  const count = pop === "up" ? aboveCount : belowCount;
  const people = (n: number) => (n === 1 ? "1 person" : `${n} people`);
  const youRow = me && (
    <li className="me">
      <span>#{me.rank}</span>
      <b>You</b>
      <em>{me.points}</em>
    </li>
  );

  return (
    <div className="top-stats" aria-label="Your streak and rank">
      <span className={`tb-streak${done ? " done" : ""}`} title={tip} aria-label={tip} role="img">
        <Icon name="flame" size={17} />
        <span className="tb-streak-txt">
          <span className="tb-streak-num">
            <b><GsapNumber to={streak} duration={1.2} /></b>
            <em>{streak === 1 ? "day" : "days"}</em>
          </span>
          <small>streak</small>
        </span>
      </span>

      <div className="tb-step" ref={stepRef}>
        <button
          type="button"
          className={`tb-arrow up${pop === "up" ? " on" : ""}`}
          aria-label="Show the people ranked above you"
          aria-expanded={pop === "up"}
          disabled={!data}
          onClick={() => setPop((p) => (p === "up" ? null : "up"))}
        >
          <Icon name="chevron" size={18} />
        </button>
        <span className="tb-rank" title={rank ? `Your rank in Class ${data?.classLevel}` : ""}>
          {rank ? <GsapNumber to={rank} duration={1.2} /> : "–"}
        </span>
        <button
          type="button"
          className={`tb-arrow down${pop === "down" ? " on" : ""}`}
          aria-label="Show the people ranked below you"
          aria-expanded={pop === "down"}
          disabled={!data}
          onClick={() => setPop((p) => (p === "down" ? null : "down"))}
        >
          <Icon name="chevron" size={18} />
        </button>

        {pop && data && (
          <div className="tb-pop" role="dialog" aria-label={pop === "up" ? "People above you" : "People below you"}>
            <p className="tb-pop-h">
              <b>{people(count)}</b> {pop === "up" ? "above you" : "below you"} in Class {data.classLevel}
            </p>
            <ol>
              {pop === "down" && youRow}
              {list.map((e) => (
                <li key={e.id}>
                  <span>#{e.rank}</span>
                  <b>{e.name}</b>
                  <em>{e.points}</em>
                </li>
              ))}
              {pop === "up" && youRow}
            </ol>
            {count === 0 && <p className="tb-pop-none">{pop === "up" ? "You are at the top." : "Nobody is below you yet."}</p>}
            {count > list.length && <p className="tb-pop-none">and {people(count - list.length)} more</p>}
          </div>
        )}
      </div>
    </div>
  );
}
