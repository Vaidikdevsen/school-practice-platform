"use client";

import { useState } from "react";
import Icon from "@/components/Icon";
import CardDoodle from "@/components/CardDoodle";
import { CLASSES, className, useStored } from "@/components/teacher/teacher";

type Req = { id: string; kind: string; classId: string; note: string; at: number };

/* Ask the admin to upload a digital book, a PYQ paper or a mock test that is not in the app yet. */
export default function RequestsPage() {
  const [reqs, setReqs, ready] = useStored<Req[]>("boardprep.teacher.requests", []);
  const [kind, setKind] = useState("Digital book");
  const [cls, setCls] = useState(CLASSES[0].id);
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");
  if (!ready) return null;

  const send = () => {
    if (!note.trim()) return setMsg("Write what you need, for example the book name or the chapter.");
    setReqs([{ id: String(Date.now()), kind, classId: cls, note: note.trim(), at: Date.now() }, ...reqs].slice(0, 20));
    setNote("");
    setMsg("Request saved on this device. It is not sent to the admin yet, because the message service is not built.");
  };

  return (
    <div className="tch-sub-stack">
      <section className="card tinted a-copper has-doodle tch-block">
        <CardDoodle name="book" />
        <div className="tch-block-head">
          <span className="offer-ico">
            <Icon name="send" size={22} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2>Ask the admin to upload</h2>
            <p className="muted tch-lead">
              Need a digital book, a previous year paper or a mock test that is not in the app yet? Ask here.
            </p>
          </div>
        </div>
        <div className="tch-req">
          <div>
            <label className="tch-label" htmlFor="rq-kind">
              What
            </label>
            <select id="rq-kind" className="select" value={kind} onChange={(e) => setKind(e.target.value)}>
              <option>Digital book</option>
              <option>PYQ paper</option>
              <option>Mock test</option>
            </select>
          </div>
          <div>
            <label className="tch-label" htmlFor="rq-class">
              For class
            </label>
            <select id="rq-class" className="select" value={cls} onChange={(e) => setCls(e.target.value)}>
              {CLASSES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <label className="tch-label" htmlFor="rq-note">
          Details
        </label>
        <textarea
          id="rq-note"
          className="tch-input"
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Book name, year, chapter"
        />
        <button type="button" className="btn btn-primary tch-send" onClick={send}>
          Send request
        </button>
        {msg && (
          <p className="notice" role="status">
            {msg}
          </p>
        )}
        {reqs.length > 0 && (
          <ul className="tch-list" style={{ marginTop: "1rem" }}>
            {reqs.map((r) => (
              <li key={r.id} className="tch-item">
                <span style={{ display: "inline-flex", alignItems: "center", flexWrap: "wrap", gap: "0.3rem" }}>
                  <b>{r.kind}</b> <span className="tch-class" style={{ margin: 0 }}>{className(r.classId)}</span>
                  <small style={{ display: "block", width: "100%", marginTop: "0.15rem" }}>{r.note}</small>
                </span>
                <span className="tch-tag mid">Waiting</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
