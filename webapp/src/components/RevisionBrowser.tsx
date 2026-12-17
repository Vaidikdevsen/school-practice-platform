"use client";

import { useEffect, useState } from "react";
import ClassNote from "@/components/ClassNote";
import SheetShelf from "@/components/SheetShelf";
import { useClassLevel } from "@/lib/useClassLevel";
import type { RevisionItem } from "@/lib/revision";
import {
  fetchRevisionSheets,
  getInitialRevisionSheets,
  type RevisionSheetItem,
} from "@/lib/revisionClient";

export default function RevisionBrowser({
  sheets,
  videos,
  initialChapter,
  initialTab,
}: {
  sheets: RevisionItem[];
  videos: RevisionItem[];
  initialChapter: string;
  initialTab: "sheets" | "videos";
}) {
  const [classLevel] = useClassLevel();
  const [tab, setTab] = useState<"sheets" | "videos">(initialTab);
  const [chapter, setChapter] = useState(initialChapter);
  const [revisionSheets, setRevisionSheets] = useState<RevisionSheetItem[]>(() =>
    getInitialRevisionSheets()
  );

  useEffect(() => {
    let active = true;
    setRevisionSheets(getInitialRevisionSheets());
    fetchRevisionSheets(undefined, (synced) => {
      if (active && synced && synced.length > 0) {
        setRevisionSheets(synced);
      }
    })
      .then((loaded) => {
        if (active && loaded && loaded.length > 0) {
          setRevisionSheets(loaded);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Strictly filter revision sheets and file items to ONLY the student's current class (10 or 12)
  const classRevisionSheets = revisionSheets.filter((s) => s.classLevel === classLevel);
  const pool = (tab === "sheets" ? sheets : videos).filter((i) => i.classLevel === classLevel);

  // If the selected chapter does not belong to the student's current class (10 vs 12), clear it immediately
  useEffect(() => {
    if (!chapter) return;
    const belongsToCurrentClass =
      classRevisionSheets.some((s) => s.chapterSlug === chapter) ||
      pool.some((i) => i.chapterSlug === chapter);
    if (!belongsToCurrentClass) {
      setChapter("");
    }
  }, [classLevel, chapter, classRevisionSheets, pool]);

  const validChapter =
    chapter &&
    (classRevisionSheets.some((s) => s.chapterSlug === chapter) ||
      pool.some((i) => i.chapterSlug === chapter))
      ? chapter
      : "";

  const list = pool.filter((i) => !validChapter || i.chapterSlug === validChapter);
  const chapterName = validChapter
    ? classRevisionSheets.find((s) => s.chapterSlug === validChapter)?.chapterName ??
      pool.find((i) => i.chapterSlug === validChapter)?.chapter ??
      validChapter
    : "";

  const noun = tab === "sheets" ? "revision sheets" : "short videos";
  const count = tab === "sheets" ? classRevisionSheets.length : list.length;

  return (
    <div className="stack">
      <div className="row-between">
        <div>
          <h1 style={{ fontSize: "1.8rem" }}>Class {classLevel} Revision</h1>
          <p style={{ margin: 0 }}>
            Showing Class {classLevel} chapter-wise revision sheet PDFs from storage.
          </p>
          <ClassNote classLevel={classLevel} />
        </div>
      </div>

      <div className="seg" role="group" aria-label="Type" style={{ alignSelf: "flex-start" }}>
        {(
          [
            ["sheets", `Class ${classLevel} Revision PDFs (${classRevisionSheets.length})`],
            ["videos", "Short videos"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`seg-btn ${tab === key ? "on" : ""}`}
            aria-pressed={tab === key}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {validChapter && (
        <p className="muted" style={{ margin: 0 }}>
          Focused on Class {classLevel} • <strong>{chapterName}</strong>.{" "}
          <button type="button" className="btn btn-ghost small" onClick={() => setChapter("")}>
            Show all Class {classLevel} chapters
          </button>
        </p>
      )}

      <SheetShelf
        key={`shelf-class-${classLevel}`}
        items={list}
        revisionSheets={classRevisionSheets}
        classLevel={classLevel}
        kind={tab}
        selectedChapter={validChapter}
        onSelectChapter={(slug) => setChapter(slug)}
      />

      <p className="muted" role="status">
        {count} Class {classLevel} {count === 1 ? noun.replace(/s$/, "") : noun}
      </p>

      {tab === "videos" && pool.length === 0 && (
        <div className="card">
          <h3>No {noun} for Class {classLevel} yet</h3>
          <p className="muted">They will appear here once they are added for Class {classLevel}.</p>
        </div>
      )}
    </div>
  );
}
