"use client";

import { ALL_SUBJECT_NAMES } from "@/lib/subjects";
import { createContext, useContext, useEffect, useState } from "react";
import { apiCall } from "@/lib/apiAuth";
import type { TeacherOverview } from "@/functions/teacherOverview";

/*
 * Shared pieces of the teacher dashboard: the sample classes, the "which class" choice that every teacher page follows,
 * and a tiny helper that keeps a teacher's entries in this browser.
 */

export const SUBJECT = "Mathematics";
export const TEACHER_SUBJECTS = ALL_SUBJECT_NAMES;

export type Klass = { id: string; name: string; students: number; active: number; avg: number };

export const CLASSES: Klass[] = [
  { id: "10a", name: "10-A", students: 38, active: 29, avg: 68 },
  { id: "10b", name: "10-B", students: 41, active: 27, avg: 61 },
  { id: "10c", name: "10-C", students: 36, active: 24, avg: 65 },
  { id: "12a", name: "12-A", students: 35, active: 30, avg: 72 },
  { id: "12c", name: "12-C", students: 33, active: 19, avg: 54 },
];

/* percent of each class that did the activity, and the class average score (sample numbers) */
export const ACTIVITIES: { name: string; did: Record<string, number>; score?: Record<string, number> }[] = [
  { name: "Question of the Day", did: { "10a": 74, "10b": 58, "10c": 62, "12a": 81, "12c": 49 }, score: { "10a": 66, "10b": 59, "10c": 63, "12a": 74, "12c": 52 } },
  { name: "Latest mock test", did: { "10a": 63, "10b": 44, "10c": 50, "12a": 77, "12c": 36 }, score: { "10a": 61, "10b": 54, "10c": 58, "12a": 69, "12c": 47 } },
  { name: "Revision sheet", did: { "10a": 55, "10b": 40, "10c": 45, "12a": 68, "12c": 30 } },
  { name: "PYQ practice", did: { "10a": 70, "10b": 52, "10c": 60, "12a": 79, "12c": 41 }, score: { "10a": 64, "10b": 57, "10c": 61, "12a": 71, "12c": 50 } },
];

export const DOUBTS: { id: string; classId: string; student: string; text: string; days: number }[] = [];

export const WEAK = [
  { classId: "12c", chapter: "Integrals", students: 14 },
  { classId: "10b", chapter: "Quadratic Equations", students: 17 },
  { classId: "10c", chapter: "Polynomials", students: 11 },
  { classId: "10a", chapter: "Trigonometry", students: 9 },
  { classId: "12a", chapter: "Matrices", students: 7 },
];

export const STUDENTS = [
  { id: "s1", classId: "10a", name: "Meera T." },
  { id: "s2", classId: "10a", name: "Nisha V." },
  { id: "s3", classId: "10b", name: "Rohan K." },
  { id: "s4", classId: "10b", name: "Kabir D." },
  { id: "s8", classId: "10c", name: "Ananya R." },
  { id: "s5", classId: "12a", name: "Dev M." },
  { id: "s6", classId: "12c", name: "Aarti S." },
  { id: "s7", classId: "12c", name: "Imran P." },
];

export const className = (id: string) => CLASSES.find((c) => c.id === id)?.name ?? "";
export const inSel = (sel: string, id: string) => sel === "all" || sel === id;
export const scopeText = (sel: string) => (sel === "all" ? "all your classes" : `Class ${className(sel)}`);

/** Keeps a value in this browser. Loads immediately on client and saves on every change. */
export function useStored<T>(key: string, init: T): [T, (v: T) => void, boolean] {
  const [value, setValue] = useState<T>(init);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setValue(JSON.parse(raw) as T);
    } catch {
      /* storage can be blocked: start with the default */
    }
    setReady(true);
  }, [key]);
  const set = (v: T) => {
    setValue(v);
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {
      /* ignore: the page still works for this visit */
    }
  };
  return [value, set, ready];
}

const Ctx = createContext<{ sel: string; setSel: (s: string) => void }>({ sel: "all", setSel: () => undefined });
export const useClassChoice = () => useContext(Ctx);
export const ClassChoiceProvider = Ctx.Provider;

const SubjectCtx = createContext(SUBJECT);
export const useTeacherSubject = () => useContext(SubjectCtx);
export const TeacherSubjectProvider = SubjectCtx.Provider;

export const dayLabel = (i: number) => {
  const d = new Date(Date.now() + i * 86_400_000);
  const name = i === 0 ? "Today" : i === 1 ? "Tomorrow" : d.toLocaleDateString(undefined, { weekday: "long" });
  return `${name} · ${d.toLocaleDateString(undefined, { day: "numeric", month: "short" })}`;
};


/* ---- Live class data (from /api/teacher/overview) ---- */
type OverviewState = { data: TeacherOverview | null; loading: boolean; error: string | null; reload: () => void };
const OverviewCtx = createContext<OverviewState>({ data: null, loading: true, error: null, reload: () => undefined });
export const useOverview = () => useContext(OverviewCtx);

export function useOverviewLoader(): OverviewState {
  const [data, setData] = useState<TeacherOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiCall<TeacherOverview>("/api/teacher/overview", undefined, {
      forceNetwork: tick > 0,
      onUpdate: (fresh) => !cancelled && setData(fresh),
    })
      .then((d) => {
        if (cancelled) return;
        if (d) {
          setData(d);
          setError(null);
        } else setError("Could not reach the server.");
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Could not load class data."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [tick]);
  return { data, loading, error, reload: () => setTick((n) => n + 1) };
}
export const OverviewProvider = OverviewCtx.Provider;
