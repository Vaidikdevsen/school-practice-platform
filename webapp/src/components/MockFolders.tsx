"use client";

import { useRouter } from "next/navigation";
import FolderRail, { type RailFolder } from "@/components/FolderRail";
import { subjectById, testMarks } from "@/data/contentMeta";
import type { Attempt, Test } from "@/lib/types";

/* One folder per subject. Tap it and a slider of that subject's mock tests opens; tap a test to start it. */
export default function MockFolders({ tests, attempts }: { tests: Test[]; attempts: Attempt[] | null }) {
  const router = useRouter();
  const bySubject = new Map<string, Test[]>();
  for (const t of tests) bySubject.set(t.subjectId, [...(bySubject.get(t.subjectId) ?? []), t]);

  const folders: RailFolder[] = [...bySubject.entries()].map(([subjectId, list]) => ({
    id: subjectId,
    label: subjectById(subjectId)?.name ?? "Mock tests",
    sub: `${list.length} ${list.length === 1 ? "test" : "tests"}`,
    entries: list.map((t) => {
      const last = attempts?.find((a) => a.testId === t.id);
      return {
        key: t.id,
        label: t.title,
        sub: `${t.questionIds.length} questions, ${testMarks(t)} marks, ${t.durationMinutes} min${last ? `. Last: ${last.result.percentage}%` : ""}`,
        value: t.id,
      };
    }),
  }));

  return <FolderRail folders={folders} hint="Tap a subject folder, then slide through its tests and tap one to start." onPick={(_f, entry) => router.push(`/student/tests/${entry.value}`)} />;
}
