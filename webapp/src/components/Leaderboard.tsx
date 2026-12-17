"use client";

import { useCallback, useEffect, useState } from "react";
import Icon from "@/components/Icon";
import { apiCall } from "@/lib/apiAuth";
import type { LeaderEntry, LeaderboardData } from "@/functions/leaderboard";
import "@/styles/leaderboard.css";

/* Section and whole-class rankings. Flame = days in a row (15 minutes a day), bolt = points. Each board shows a few rows around you; the arrows reveal people above and below. */

function useLeaderboard(classLevel?: 10 | 12, section?: string) {
  const [data, setData] = useState<LeaderboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const qs = new URLSearchParams();
  if (classLevel) qs.set("classLevel", String(classLevel));
  if (section) qs.set("section", section);
  const path = `/api/leaderboard${qs.size ? `?${qs}` : ""}`;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiCall<LeaderboardData>(path, undefined, { forceNetwork: true })
      .then((d) => {
        if (cancelled) return;
        if (d) {
          setData(d);
          setError(null);
        } else setError("Could not reach the server.");
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Could not load the rankings."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [path, tick]);

  return { data, error, loading, reload: () => setTick((n) => n + 1) };
}

function Row({ e }: { e: LeaderEntry }) {
  const hot = e.streak >= 3;
  return (
    <li className={`lb-row${e.isMe ? " me" : ""}${e.rank <= 3 ? ` top top-${e.rank}` : ""}`}>
      <span className="lb-rank">{e.rank <= 3 ? <Icon name="trophy" size={16} /> : null}{e.rank}</span>
      <span className="lb-name">
        {e.name}
        {e.isMe && <em>You</em>}
        <small>
          {e.attempts === 0 ? "Daily question only" : `${e.attempts} ${e.attempts === 1 ? "test" : "tests"} · ${e.avg}% average`}
        </small>
      </span>
      <span className={`lb-streak${e.streak > 0 ? " on" : ""}`} title={`${e.streak} ${e.streak === 1 ? "day" : "days"} in a row`}>
        <Icon name="flame" size={14} />
        {e.streak}
      </span>
      <span className={`lb-points${hot ? " hot" : ""}`} title="Points: marks plus consistency (streak, active days, practice)">
        <Icon name="bolt" size={16} />
        {e.points}
      </span>
    </li>
  );
}

const WINDOW = 5; // rows shown at first, around you
const STEP = 5; // rows each arrow reveals

function Board({ title, sub, rows, empty }: { title: string; sub: string; rows: LeaderEntry[]; empty: string }) {
  const [range, setRange] = useState<{ s: number; e: number }>(() => {
    const me = rows.findIndex((r) => r.isMe);
    const start = Math.max(0, (me < 0 ? 0 : me) - 2);
    const end = Math.min(rows.length, start + WINDOW);
    return { s: Math.max(0, end - WINDOW), e: end };
  });
  const above = range.s;
  const below = rows.length - range.e;
  const shown = rows.slice(range.s, range.e);

  return (
    <section className="lb-card" aria-label={title}>
      <header>
        <h3>{title}</h3>
        <p>{sub}</p>
      </header>
      {rows.length === 0 ? (
        <p className="lb-empty">{empty}</p>
      ) : (
        <>
          {above > 0 && (
            <button type="button" className="lb-more up" onClick={() => setRange((r) => ({ ...r, s: Math.max(0, r.s - STEP) }))}>
              <Icon name="chevron" size={18} />
              <span>Show {Math.min(STEP, above)} above</span>
            </button>
          )}
          <ol>{shown.map((e) => <Row key={e.id} e={e} />)}</ol>
          {below > 0 && (
            <button type="button" className="lb-more down" onClick={() => setRange((r) => ({ ...r, e: Math.min(rows.length, r.e + STEP) }))}>
              <Icon name="chevron" size={18} />
              <span>Show {Math.min(STEP, below)} below</span>
            </button>
          )}
        </>
      )}
    </section>
  );
}

export default function Leaderboard({ staff = false }: { staff?: boolean }) {
  const [level, setLevel] = useState<10 | 12>(10);
  const [section, setSection] = useState("");
  const { data, error, loading, reload } = useLeaderboard(staff ? level : undefined, staff ? section : undefined);

  const first = useCallback(() => data?.sections[0] ?? "", [data]);
  useEffect(() => {
    if (staff && data && !section) setSection(first());
  }, [staff, data, section, first]);

  if (error) {
    return (
      <p className="notice" role="alert">
        {error} <button type="button" className="tch-mini-link" onClick={reload}>Try again</button>
      </p>
    );
  }
  if (!data) return <p className="muted">{loading ? "Loading rankings…" : ""}</p>;

  const { me } = data;
  return (
    <div className="lb">
      {staff && (
        <div className="lb-pick">
          <label>
            Class
            <select className="tch-input" value={level} onChange={(e) => { setLevel(Number(e.target.value) as 10 | 12); setSection(""); }}>
              <option value={10}>Class 10</option>
              <option value={12}>Class 12</option>
            </select>
          </label>
          <label>
            Section
            <select className="tch-input" value={data.section} onChange={(e) => setSection(e.target.value)}>
              {data.sections.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
        </div>
      )}

      {!staff && (
        <div className="lb-me">
          <div className="lb-me-card">
            <span className="lb-me-ico"><Icon name="trophy" size={20} /></span>
            <b>{data.sectionRank ? `#${data.sectionRank}` : "–"}</b>
            <span>in section {data.classLevel}-{data.section}</span>
            <small>{data.sectionRank ? `of ${data.sectionSize} students` : "Study today: answer the daily question, open a revision sheet or take a test"}</small>
          </div>
          <div className="lb-me-card">
            <span className="lb-me-ico"><Icon name="results" size={20} /></span>
            <b>{data.classRank ? `#${data.classRank}` : "–"}</b>
            <span>in Class {data.classLevel}</span>
            <small>{data.classRank ? `of ${data.classSize} students` : "All sections together"}</small>
          </div>
          <div className="lb-me-card hot">
            <span className="lb-me-ico"><Icon name="flame" size={20} /></span>
            <b>{me?.streak ?? 0}</b>
            <span>day streak</span>
            <small>
              {data.todaySeconds >= data.goalSeconds
                ? "Today counted"
                : `${Math.floor(data.todaySeconds / 60)} of ${Math.floor(data.goalSeconds / 60)} min today to keep it`}
            </small>
          </div>
          <div className="lb-me-card hot">
            <span className="lb-me-ico"><Icon name="bolt" size={20} /></span>
            <b>{me?.points ?? 0}</b>
            <span>points</span>
            <small>{me ? `${me.activeDays} active days · ${me.avg}% average` : "Marks + consistency"}</small>
          </div>
        </div>
      )}

      <div className="lb-boards">
        <Board
          key={`s-${data.classLevel}-${data.section}-${data.sectionBoard.length}`}
          title={`Section ${data.classLevel}-${data.section}`}
          sub={`${data.sectionSize} ranked`}
          rows={data.sectionBoard}
          empty="Nobody in this section has taken a test or answered the daily question in the last 30 days."
        />
        <Board
          key={`c-${data.classLevel}-${data.classBoard.length}`}
          title={`All of Class ${data.classLevel}`}
          sub={`${data.classSize} ranked, every section`}
          rows={data.classBoard}
          empty="Nobody in this class has taken a test or answered the daily question in the last 30 days."
        />
      </div>

      <p className="lb-note">
        Rank rewards consistency, not just marks. Your streak grows by one for each day you spend at least 15 minutes on BoardPrep. Points come from your average mock score, your streak, how many days you
        studied in the last {data.formula.windowDays} days, mock tests taken, Question of the Day answers, revision sheets opened and
        papers opened. Show up every day to climb the board.
      </p>
    </div>
  );
}
