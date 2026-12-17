"use client";

import { useState } from "react";
import FolderRail, { type RailFolder } from "@/components/FolderRail";
import type { Paper } from "@/lib/papers";
import { SUBJECTS_BY_CLASS } from "@/lib/subjects";



const YEARS_SHOWN = 5;

export default function PaperFolders({
  papers,
  classLevel,
  selectedYear,
  selectedSubject,
  onSelectFilter,
}: {
  papers: Paper[];
  classLevel: 10 | 12;
  selectedYear: number | null;
  selectedSubject: string | null;
  onSelectFilter: (year: number, subjectSlug: string) => void;
}) {
  const [note, setNote] = useState("");

  const thisYear = new Date().getFullYear();
  const classPapers = papers.filter((p) => p.classLevel === classLevel);
  const subjectsForClass = SUBJECTS_BY_CLASS[classLevel] ?? SUBJECTS_BY_CLASS[10];
  const yearSet = new Set<number>(classPapers.map((p) => p.year));
  for (let y = thisYear - 1; y > thisYear - 1 - YEARS_SHOWN; y--) yearSet.add(y);

  const folders: RailFolder[] = [...yearSet]
    .sort((a, b) => b - a)
    .map((year) => {
      const available = new Set(classPapers.filter((p) => p.year === year).map((p) => p.subjectSlug));
      return {
        id: String(year),
        label: String(year),
        sub: available.size ? `${available.size} ${available.size === 1 ? "subject" : "subjects"}` : "No papers yet",
        entries: subjectsForClass.map((sub) => ({
          key: sub.slug,
          label: sub.name,
          sub: available.has(sub.slug) ? "Papers available" : "Not added yet",
          muted: !available.has(sub.slug),
          value: available.has(sub.slug) ? `${year}:${sub.slug}` : `missing:${sub.name} ${year}`,
        })),
      };
    });

  return (
    <section aria-label="Paper folders">
      <h2 className="pf-title">Years</h2>
      <FolderRail
        folders={folders}
        hint="Tap a year folder, then slide through the subjects and tap one to show its papers below."
        activeKey={selectedYear && selectedSubject ? `${selectedYear}:${selectedSubject}` : null}
        onPick={(_folder, entry) => {
          if (entry.value.startsWith("missing:")) {
            setNote(`${entry.value.replace("missing:", "")} papers have not been added yet.`);
            return;
          }
          setNote("");
          const [y, s] = entry.value.split(":");
          onSelectFilter(Number(y), s);
        }}
      />
      <p className="muted" role="status" style={{ minHeight: "1.4em", marginTop: "0.5rem" }}>
        {note}
      </p>
    </section>
  );
}