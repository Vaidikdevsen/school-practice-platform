"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ClassNote from "@/components/ClassNote";
import PaperFolders from "@/components/PaperFolders";
import { useClassLevel } from "@/lib/useClassLevel";
import type { Paper } from "@/lib/papers";

export default function PaperBrowser({ papers }: { papers: Paper[] }) {
  const router = useRouter();
  const [classLevel] = useClassLevel();
  const [filterYear, setFilterYear] = useState<number | null>(null);
  const [filterSubject, setFilterSubject] = useState<string | null>(null);

  // Filter papers based on class level and active folder selection
  const visiblePapers = papers.filter((p) => {
    if (p.classLevel !== classLevel) return false;
    if (filterYear && p.year !== filterYear) return false;
    if (filterSubject && p.subjectSlug !== filterSubject) return false;
    return true;
  });

  function handleFilterSelect(year: number, subjectSlug: string) {
    setFilterYear(year);
    setFilterSubject(subjectSlug);
  }

  function handleClearFilter() {
    setFilterYear(null);
    setFilterSubject(null);
  }

  return (
    <div className="stack" style={{ gap: "1.5rem" }}>
      <div className="row-between">
        <div>
          <h1 style={{ fontSize: "1.8rem" }}>Previous-year papers</h1>
          <p style={{ margin: 0 }}>
            Original CBSE board papers. Select a year and subject folder to view papers.
          </p>
          <ClassNote classLevel={classLevel} />
        </div>
      </div>

      {/* Animated Year Folders */}
      <PaperFolders
        papers={papers}
        classLevel={classLevel}
        selectedYear={filterYear}
        selectedSubject={filterSubject}
        onSelectFilter={handleFilterSelect}
      />

      {/* Active Filter Indicator */}
      <div className="row-between" style={{ alignItems: "center" }}>
        <p className="muted" role="status" style={{ margin: 0 }}>
          {visiblePapers.length} {visiblePapers.length === 1 ? "paper" : "papers"}
          {filterYear && filterSubject && (
            <span> for {filterYear} ({filterSubject.toUpperCase()})</span>
          )}
        </p>
        {(filterYear || filterSubject) && (
          <button
            type="button"
            onClick={handleClearFilter}
            className="btn btn-ghost"
            style={{ fontSize: "0.85rem", padding: "4px 10px" }}
          >
            Clear Filter (Show All)
          </button>
        )}
      </div>

      {visiblePapers.length === 0 ? (
        <div className="card">
          <h3>No matching papers</h3>
          <p className="muted">No papers found for the selected year and subject.</p>
        </div>
      ) : (
        <ul className="stack" style={{ gap: "0.75rem", listStyle: "none", padding: 0 }}>
          {visiblePapers.map((p) => (
            <li key={p.id} className="card row-between" style={{ alignItems: "center" }}>
              <div>
                <h3 style={{ margin: "0 0 0.25rem 0", fontSize: "1.05rem" }}>{p.title}</h3>
                <span className="muted" style={{ fontSize: "0.85rem" }}>
                  <span className="tag">CBSE</span> Class {p.classLevel} • {p.year} • {p.subject}
                </span>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => router.push(`/student/pyqs/view?id=${p.id}`)}
                  className="btn btn-primary"
                  style={{ minWidth: "120px" }}
                >
                  Open paper
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}