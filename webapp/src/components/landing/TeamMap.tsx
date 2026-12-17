"use client";

import { useEffect, useState } from "react";

/*
 * The team section: one group photo with a small label pill beside each person's head, and a row of cards under it
 * (number, icon, name, role). Pill positions are percentages of the photo (x from the left, y from the top).
 * To place them on a real photo, open the team page (/team) with ?place=1 and click beside each head: the numbers appear
 * at the bottom. ?demo=1 shows the layout on public/team/example-team.jpg.
 */
type Icon = "code" | "db" | "server" | "shield" | "star";
type Person = {
  n: number; name: string; role: string; label: string; icon: Icon; x: number; y: number;
  bio?: string; // add each person's bio here
};

// Mentor in front, two students behind on each side. x, y = where the pill sits on the photo.
const PEOPLE: Person[] = [
  { n: 1, name: "Bhargow Kumar", role: "Frontend developer", label: "Frontend", icon: "code", x: 26, y: 12 },
  { n: 2, name: "Vaidik Dev Sen", role: "Database manager", label: "Database", icon: "db", x: 40, y: 20 },
  { n: 3, name: "Aditya Kumar", role: "Backend developer", label: "Backend", icon: "server", x: 62, y: 20 },
  { n: 4, name: "Pragyan Prakhar", role: "Bug and security tester", label: "Testing & security", icon: "shield", x: 76, y: 12 },
  { n: 5, name: "Sourav Sarkar", role: "Mentor", label: "Mentor", icon: "star", x: 50, y: 48 },
];

// The example photo has four people and no mentor, so its pills are placed on its own heads.
const DEMO: Person[] = [
  { ...PEOPLE[0], x: 27.5, y: 6.7 },
  { ...PEOPLE[1], x: 42.4, y: 22.7 },
  { ...PEOPLE[2], x: 59.8, y: 10.7 },
  { ...PEOPLE[3], x: 77, y: 19.6 },
];

function Glyph({ name }: { name: Icon }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
      {name === "code" && <path {...p} d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />}
      {name === "db" && (
        <g {...p}>
          <ellipse cx="12" cy="6" rx="7" ry="3" />
          <path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.300 7-3V6M5 12c0 1.700 3.100 3 7 3s7-1.300 7-3" />
        </g>
      )}
      {name === "server" && (
        <g {...p}>
          <rect x="3" y="4" width="18" height="7" rx="2" />
          <rect x="3" y="13" width="18" height="7" rx="2" />
          <path d="M7 7.500h.01M7 16.500h.01" />
        </g>
      )}
      {name === "shield" && <path {...p} d="M12 3l8 3v6c0 4.500-3.300 7.800-8 9-4.700-1.200-8-4.500-8-9V6z" />}
      {name === "star" && <path {...p} d="M12 3l2.700 5.600 6.100.8-4.500 4.200 1.100 6.100L12 16.800 6.600 19.700l1.100-6.100L3.200 9.400l6.100-.8z" />}
    </svg>
  );
}

export default function TeamMap() {
  const [edit, setEdit] = useState(false);
  const [demo, setDemo] = useState(false);
  const [picked, setPicked] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setEdit(q.has("place"));
    setDemo(q.has("demo"));
  }, []);

  const onPhoto = demo ? DEMO : PEOPLE;

  return (
    <div className="tm">
      <div
        className="tm-frame"
        onClick={(e) => {
          if (!edit) return;
          const r = e.currentTarget.getBoundingClientRect();
          setPicked({
            x: Math.round(((e.clientX - r.left) / r.width) * 1000) / 10,
            y: Math.round(((e.clientY - r.top) / r.height) * 1000) / 10,
          });
        }}
      >
        {/* stand-in figures, covered by the real photo once public/team/team.jpg exists */}
        <div className="tm-art" aria-hidden="true" hidden={demo}>
          {PEOPLE.map((p) => (
            <span key={p.n} className={`tm-fig${p.n === 5 ? " front" : ""}`} style={{ left: `${p.x + (p.n === 1 ? 4 : p.n === 4 ? -4 : 0)}%`, top: `${p.y + 12}%` }}>
              <i />
              <b />
            </span>
          ))}
          <span className="tm-art-note">Add the team photo as public/team/team.jpg</span>
        </div>
        <div
          className="tm-photo"
          style={{ backgroundImage: demo ? "url(/team/example-team.jpg)" : "url(/team/team.jpg)" }}
          role="img"
          aria-label="The BoardPrep team: the mentor in front, four students behind"
        />
        {onPhoto.map((p) => (
          <span key={p.n} className="tm-pill" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
            <em>{String(p.n).padStart(2, "0")}</em> {p.label}
          </span>
        ))}
        {edit && picked && <div className="tm-readout">x: {picked.x} , y: {picked.y}</div>}
      </div>

      <ol className="tm-cards">
        {(demo ? DEMO : PEOPLE).map((p) => (
          <li key={p.n} className={p.n === 5 ? "mentor" : undefined}>
            <div className="tm-cardtop">
              <em>{String(p.n).padStart(2, "0")}</em>
              <Glyph name={p.icon} />
            </div>
            <b>{p.name}</b>
            <span>{p.role}</span>
            <div className="tm-bio">
              <small>Bio</small>
              <p className={p.bio ? undefined : "todo"}>{p.bio ?? ""}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
