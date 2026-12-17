"use client";

import { useState } from "react";
import Icon from "@/components/Icon";
import CardDoodle from "@/components/CardDoodle";
import Leaderboard from "@/components/Leaderboard";
import { inSel, useClassChoice, useOverview } from "@/components/teacher/teacher";

/* Who did and who did not do each activity, and the weak chapters with a suggested action. */
export default function ReportsPage() {
  const { sel } = useClassChoice();
  const { data: live } = useOverview();
  const CLASSES = live?.classes ?? [];
  const ACTIVITIES = live?.activities ?? [];
  const WEAK = live?.weak ?? [];
  const className = (id: string) => CLASSES.find((c) => c.id === id)?.name ?? "";
  const scopeText = (x: string) => (x === "all" ? "all your classes" : `Class ${className(x)}`);
  const [assigned, setAssigned] = useState<Record<string, boolean>>({});
  const classes = CLASSES.filter((c) => inSel(sel, c.id));
  const students = classes.reduce((n, c) => n + c.students, 0);
  const rows = ACTIVITIES.map((a) => {
    const did = classes.reduce((n, c) => n + Math.round((c.students * (a.did[c.id] ?? 0)) / 100), 0);
    const score = a.score
      ? Math.round(classes.reduce((n, c) => n + (a.score?.[c.id] ?? 0) * c.students, 0) / Math.max(students, 1))
      : null;
    return { name: a.name, did, notDid: students - did, score };
  });
  const weak = WEAK.filter((w) => inSel(sel, w.classId)).sort((a, b) => b.students - a.students);

  return (
    <div className="tch-sub-stack">
      <section className="card tinted a-blue has-doodle tch-block">
        <CardDoodle name="chart" />
        <div className="tch-block-head">
          <span className="offer-ico">
            <Icon name="results" size={22} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2>Who did what</h2>
            <p className="muted tch-lead">
              Activity participation across {scopeText(sel)} ({students} students).
            </p>
          </div>
        </div>
        <div className="tch-table-wrap">
          <table className="tch-table">
            <thead>
              <tr>
                <th>Activity</th>
                <th>Did</th>
                <th>Did not</th>
                <th>Average score</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => {
                const pct = Math.round((a.did / Math.max(students, 1)) * 100);
                return (
                  <tr key={a.name}>
                    <td>
                      <strong>{a.name}</strong>
                    </td>
                    <td>
                      {a.did} <small>({pct}%)</small>
                    </td>
                    <td>{a.notDid}</td>
                    <td>
                      {a.score === null ? (
                        <span className="muted">No score</span>
                      ) : (
                        <span className={`tch-tag ${a.score >= 65 ? "ok" : "mid"}`}>{a.score}%</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card tinted a-copper has-doodle tch-block">
        <CardDoodle name="target" />
        <div className="tch-block-head">
          <span className="offer-ico">
            <Icon name="target" size={22} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2>Chapters needing attention</h2>
            <p className="muted tch-lead">Chapters where students scored under 60% and could use a quick revision set.</p>
          </div>
        </div>
        <ul className="tch-list">
          {weak.map((w) => {
            const key = w.classId + w.chapter;
            const isDone = Boolean(assigned[key]);
            return (
              <li key={key} className="tch-item">
                <span style={{ display: "inline-flex", alignItems: "center", flexWrap: "wrap", gap: "0.3rem" }}>
                  <b>{w.chapter}</b> <span className="tch-class" style={{ margin: 0 }}>{className(w.classId)}</span>
                  <small style={{ display: "block", width: "100%", marginTop: "0.15rem" }}>{w.students} students under 60%</small>
                </span>
                <button
                  type="button"
                  className={`btn ${isDone ? "btn-primary" : "btn-ghost"}`}
                  onClick={() => setAssigned((prev) => ({ ...prev, [key]: !prev[key] }))}
                >
                  {isDone ? "Revision assigned ✓" : "Assign revision"}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="card tinted a-sand has-doodle tch-block">
        <div className="tch-block-head">
          <span className="offer-ico">
            <Icon name="trophy" size={22} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2>Rankings</h2>
            <p className="muted tch-lead">Section and whole-class ranking. Points are the average score plus a bonus for daily streaks.</p>
          </div>
        </div>
        <Leaderboard staff />
      </section>
    </div>
  );
}
