import {
  backendSupabaseConfigured,
  bearerToken,
  getSupabaseAdmin,
  HttpError,
  verifyStudentToken,
} from "../config/supabaseAdmin";
import { ok, toResponse, fail, type BackendRequest, type BackendResponse } from "./http";

/*
 * Real numbers for the teacher command center, computed from the tables students write to:
 *   profiles (who is in which class) + test_attempts (mock scores) + daily_attempts (Question of the Day).
 * "Active" = anything submitted in the last 7 days. Averages and weak chapters use the last 30 days.
 */

export type OverviewClass = {
  id: string;
  name: string;
  students: number;
  active: number;
  /** Mean of each student's own mock average; 0 when nobody has attempted anything yet. */
  avg: number;
  hasScores: boolean;
};
export type OverviewActivity = {
  name: string;
  did: Record<string, number>;
  score?: Record<string, number>;
};
export type OverviewWeak = { classId: string; chapter: string; students: number };
export type OverviewStudent = {
  id: string;
  name: string;
  classId: string;
  avg: number | null;
  daysSince: number | null;
};
export type TeacherOverview = {
  generatedAt: string;
  classes: OverviewClass[];
  activities: OverviewActivity[];
  weak: OverviewWeak[];
  inactive: OverviewStudent[];
  struggling: OverviewStudent[];
  latestMock: string | null;
};

type StudentRow = { id: string; full_name: string | null; class_level: number | null; section: string | null };
type AttemptRow = {
  student_id: string;
  test_id: string;
  percentage: number | string | null;
  submitted_at: string;
  topic_breakdown: unknown;
};
type DailyRow = { student_id: string; is_correct: boolean | null; submitted_date: string };

const DAY = 86_400_000;
const WEAK_BELOW = 60;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

type Group = {
  cls: { id: string; name: string };
  members: StudentRow[];
  active: number;
  avgs: number[];
  mockDone: number;
  mockScores: number[];
  qotdDone: number;
  qotdRight: number;
  qotdTotal: number;
  /** chapter name -> one list of percentages per student */
  chapters: Map<string, number[][]>;
};

export function buildOverview(
  students: StudentRow[],
  attempts: AttemptRow[],
  daily: DailyRow[],
  latestTest: { id: string; title: string } | null,
  now = Date.now()
): TeacherOverview {
  const classOf = (s: StudentRow) => {
    const level = s.class_level ?? 10;
    const sec = (s.section ?? "A").trim().toUpperCase() || "A";
    return { id: `${level}${sec.toLowerCase()}`, name: `${level}-${sec}` };
  };
  const weekAgo = now - 7 * DAY;

  const byStudent = new Map<string, AttemptRow[]>();
  for (const a of attempts) {
    const list = byStudent.get(a.student_id) ?? [];
    list.push(a);
    byStudent.set(a.student_id, list);
  }
  const dailyByStudent = new Map<string, DailyRow[]>();
  for (const d of daily) {
    const list = dailyByStudent.get(d.student_id) ?? [];
    list.push(d);
    dailyByStudent.set(d.student_id, list);
  }

  const groups = new Map<string, Group>();
  const inactive: OverviewStudent[] = [];
  const struggling: OverviewStudent[] = [];

  for (const s of students) {
    const cls = classOf(s);
    let g = groups.get(cls.id);
    if (!g) {
      g = {
        cls,
        members: [],
        active: 0,
        avgs: [],
        mockDone: 0,
        mockScores: [],
        qotdDone: 0,
        qotdRight: 0,
        qotdTotal: 0,
        chapters: new Map(),
      };
      groups.set(cls.id, g);
    }
    g.members.push(s);

    const mine = byStudent.get(s.id) ?? [];
    const myDaily = dailyByStudent.get(s.id) ?? [];
    const lastAttempt = mine.reduce((t, a) => Math.max(t, Date.parse(a.submitted_at) || 0), 0);
    const lastDaily = myDaily.reduce((t, d) => Math.max(t, Date.parse(d.submitted_date) || 0), 0);
    const last = Math.max(lastAttempt, lastDaily);
    const isActive = last >= weekAgo;
    if (isActive) g.active += 1;

    const myAvg = mine.length ? mean(mine.map((a) => Number(a.percentage) || 0)) : null;
    if (myAvg !== null) g.avgs.push(myAvg);

    const didLatest = latestTest ? mine.filter((a) => a.test_id === latestTest.id) : [];
    if (didLatest.length) {
      g.mockDone += 1;
      g.mockScores.push(Math.max(...didLatest.map((a) => Number(a.percentage) || 0)));
    }
    if (myDaily.length) {
      g.qotdDone += 1;
      g.qotdTotal += myDaily.length;
      g.qotdRight += myDaily.filter((d) => d.is_correct).length;
    }

    const perChapter = new Map<string, number[]>();
    for (const a of mine) {
      if (!Array.isArray(a.topic_breakdown)) continue;
      for (const t of a.topic_breakdown as { name?: string; percentage?: number }[]) {
        if (!t?.name || typeof t.percentage !== "number") continue;
        const arr = perChapter.get(t.name) ?? [];
        arr.push(t.percentage);
        perChapter.set(t.name, arr);
      }
    }
    for (const [name, vals] of perChapter) {
      const rows = g.chapters.get(name) ?? [];
      rows.push(vals);
      g.chapters.set(name, rows);
    }

    const row: OverviewStudent = {
      id: s.id,
      name: s.full_name?.trim() || "Student",
      classId: cls.id,
      avg: myAvg === null ? null : Math.round(myAvg),
      daysSince: last ? Math.floor((now - last) / DAY) : null,
    };
    if (!isActive) inactive.push(row);
    if (myAvg !== null && myAvg < 40) struggling.push(row);
  }

  const ordered = [...groups.values()].sort((a, b) =>
    a.cls.name.localeCompare(b.cls.name, undefined, { numeric: true })
  );
  const classes: OverviewClass[] = ordered.map((g) => ({
    id: g.cls.id,
    name: g.cls.name,
    students: g.members.length,
    active: g.active,
    avg: Math.round(mean(g.avgs)),
    hasScores: g.avgs.length > 0,
  }));

  const weak: OverviewWeak[] = [];
  for (const g of ordered) {
    for (const [chapter, perStudent] of g.chapters) {
      const low = perStudent.filter((vals) => mean(vals) < WEAK_BELOW).length;
      if (low > 0) weak.push({ classId: g.cls.id, chapter, students: low });
    }
  }
  weak.sort((a, b) => b.students - a.students);

  const activities: OverviewActivity[] = [
    {
      name: "Any practice this week",
      did: Object.fromEntries(ordered.map((g) => [g.cls.id, pct(g.active, g.members.length)])),
    },
    {
      name: "Question of the Day",
      did: Object.fromEntries(ordered.map((g) => [g.cls.id, pct(g.qotdDone, g.members.length)])),
      score: Object.fromEntries(ordered.map((g) => [g.cls.id, pct(g.qotdRight, g.qotdTotal)])),
    },
  ];
  if (latestTest) {
    activities.push({
      name: "Latest mock test",
      did: Object.fromEntries(ordered.map((g) => [g.cls.id, pct(g.mockDone, g.members.length)])),
      score: Object.fromEntries(ordered.map((g) => [g.cls.id, Math.round(mean(g.mockScores))])),
    });
  }

  return {
    generatedAt: new Date(now).toISOString(),
    classes,
    activities,
    weak: weak.slice(0, 12),
    inactive: inactive.sort((a, b) => (b.daysSince ?? 9999) - (a.daysSince ?? 9999)).slice(0, 15),
    struggling: struggling.sort((a, b) => (a.avg ?? 0) - (b.avg ?? 0)).slice(0, 15),
    latestMock: latestTest?.title ?? null,
  };
}

export async function handleTeacherOverview(req: BackendRequest): Promise<BackendResponse> {
  try {
    if (req.method.toUpperCase() !== "GET") return fail(405, "Method not allowed.");
    const user = await verifyStudentToken(bearerToken(req.headers["authorization"]));
    if (user.role !== "teacher" && user.role !== "admin") {
      throw new HttpError(403, "Teacher access is required.");
    }
    if (!backendSupabaseConfigured) throw new HttpError(503, "Backend database is not configured.");

    const db = getSupabaseAdmin();

    // A teacher with classes assigned in the admin screen only sees those classes.
    // No assignment (or admin / dev test login) means every class.
    let onlyClasses: Set<string> | null = null;
    if (user.role === "teacher" && /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(user.userId)) {
      const mine = await db.from("teacher_classes").select("class_label").eq("teacher_id", user.userId);
      if (!mine.error && mine.data && mine.data.length > 0) {
        onlyClasses = new Set(mine.data.map((r) => String(r.class_label)));
      }
    }
    const since30 = new Date(Date.now() - 30 * DAY).toISOString();
    const since7 = new Date(Date.now() - 7 * DAY).toISOString().slice(0, 10);

    const [studentsRes, attemptsRes, dailyRes, testRes] = await Promise.all([
      db
        .from("profiles")
        .select("id, full_name, class_level, section")
        .eq("role", "student")
        .eq("is_suspended", false)
        .limit(5000),
      db
        .from("test_attempts")
        .select("student_id, test_id, percentage, submitted_at, topic_breakdown")
        .gte("submitted_at", since30)
        .limit(20000),
      db
        .from("daily_attempts")
        .select("student_id, is_correct, submitted_date")
        .gte("submitted_date", since7)
        .limit(20000),
      db
        .from("tests")
        .select("id, title")
        .eq("type", "mock")
        .eq("is_published", true)
        .order("created_at", { ascending: false })
        .limit(1),
    ]);
    for (const r of [studentsRes, attemptsRes, dailyRes, testRes]) {
      if (r.error) throw new HttpError(500, `Could not load class data: ${r.error.message}`);
    }
    const allStudents = (studentsRes.data ?? []) as StudentRow[];
    const students = onlyClasses
      ? allStudents.filter((s) => {
          const sec = (s.section ?? "A").trim().toUpperCase() || "A";
          return onlyClasses!.has(`${s.class_level ?? 10}-${sec}`);
        })
      : allStudents;
    const latest = (testRes.data?.[0] as { id: string; title: string } | undefined) ?? null;
    return ok(
      buildOverview(
        students,
        (attemptsRes.data ?? []) as AttemptRow[],
        (dailyRes.data ?? []) as DailyRow[],
        latest
      )
    );
  } catch (err) {
    return toResponse(err);
  }
}
