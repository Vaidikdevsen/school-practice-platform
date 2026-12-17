"use client";

import { useEffect, useRef, useState } from "react";
import { loadGsap } from "@/lib/fx";
import { shouldSkipMotion } from "@/lib/lite";

export type RailEntry = { key: string; label: string; sub?: string; value: string; muted?: boolean };
export type RailFolder = { id: string; label: string; sub: string; entries: RailEntry[] };

/*
 * Folders with a sliding rail. Tap a folder and a horizontal slider opens below the row, with the entries flying out of
 * the folder one by one. Plain CSS and lazy-loaded GSAP, skipped in Lite Mode / Reduced Motion.
 */
export default function FolderRail({
  folders,
  hint,
  activeKey,
  onPick,
}: {
  folders: RailFolder[];
  hint: string;
  /** Marks one entry as chosen, as "folderId:entryKey". */
  activeKey?: string | null;
  onPick: (folder: RailFolder, entry: RailEntry) => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const rail = useRef<HTMLUListElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const open = folders.find((f) => f.id === openId) ?? null;

  // the entries fly out of the open folder
  useEffect(() => {
    const list = rail.current;
    if (!open || !list || shouldSkipMotion()) return;
    const from = row.current
      ?.querySelector<HTMLElement>(`[data-folder="${CSS.escape(open.id)}"]`)
      ?.getBoundingClientRect();
    const items = Array.from(list.querySelectorAll<HTMLElement>(".fr-chip"));
    if (!from || items.length === 0) return;

    let cancelled = false;
    let ctx: { revert: () => void } | null = null;

    void loadGsap().then(({ gsap }) => {
      if (cancelled || !rail.current) return;
      ctx = gsap.context(() => {
        items.forEach((el, i) => {
          const r = el.getBoundingClientRect();
          gsap.from(el, {
            x: from.left + from.width / 2 - (r.left + r.width / 2),
            y: from.bottom - r.top - 20,
            scale: 0.35,
            opacity: 0,
            rotation: i % 2 ? 9 : -9,
            duration: 0.6,
            delay: Math.min(i, 8) * 0.05,
            ease: "back.out(1.3)",
            clearProps: "transform,opacity",
          });
        });
      }, rail.current);
    });

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [openId, open]);

  const nudge = (dir: 1 | -1) =>
    rail.current?.scrollBy({
      left: dir * Math.max(220, rail.current.clientWidth * 0.7),
      behavior: "smooth",
    });

  return (
    <section className="fr" aria-label="Folders">
      <p className="muted fr-hint">{hint}</p>
      <div className="fr-row" ref={row}>
        {folders.map((f) => (
          <button
            key={f.id}
            type="button"
            data-folder={f.id}
            className={`fr-folder${openId === f.id ? " open" : ""}`}
            aria-expanded={openId === f.id}
            onClick={() => setOpenId((cur) => (cur === f.id ? null : f.id))}
          >
            <span className="fr-back">
              <i className="fr-tab" />
            </span>
            <span className="fr-sheet" />
            <span className="fr-front">
              <strong>{f.label}</strong>
              <small>{f.sub}</small>
            </span>
          </button>
        ))}
      </div>

      {open && (
        <div className="fr-railwrap">
          <div className="fr-railhead">
            <strong>{open.label}</strong>
            <span className="fr-arrows">
              <button
                type="button"
                className="fr-arrow"
                aria-label="Scroll left"
                onClick={() => nudge(-1)}
              >
                ‹
              </button>
              <button
                type="button"
                className="fr-arrow"
                aria-label="Scroll right"
                onClick={() => nudge(1)}
              >
                ›
              </button>
            </span>
          </div>
          <ul className="fr-rail" ref={rail}>
            {open.entries.map((e) => (
              <li key={e.key}>
                <button
                  type="button"
                  className={`fr-chip${e.muted ? " muted-chip" : ""}${
                    activeKey === `${open.id}:${e.key}` ? " on" : ""
                  }`}
                  aria-pressed={activeKey === `${open.id}:${e.key}`}
                  onClick={() => onPick(open, e)}
                >
                  <strong>{e.label}</strong>
                  {e.sub && <small>{e.sub}</small>}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
