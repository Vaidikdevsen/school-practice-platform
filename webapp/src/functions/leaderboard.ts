import {
  backendSupabaseConfigured,
  bearerToken,
  getSupabaseAdmin,
  HttpError,
  verifyStudentToken,
} from "../config/supabaseAdmin";
import { ok, fail, toResponse, type BackendRequest, type BackendResponse } from "./http";
import { STREAK_GOAL_SECONDS, istToday } from "./studyTime";

/*
 * Rankings for a section (like 10-A) and for the whole class (all Class 10 sections).
 *
 * The rank rewards showing up every day, not just one good mark. Over the last 30 days (India time):
 *
 *   points = average mock score x 0.5                      (up to 50)
 *          + streak: 2 points per day in a row             (up to 20)
 *          + active days: 1 point per day with any study   (up to 30)
 *          + mock tests taken: 2 points each               (up to 10)
 *          + Question of the Day answers: 1 point each     (up to 10)
 *          + revision sheets opened: 1 point each          (up to 5)
 *          + previous-year papers opened: 1 point each     (up to 5)
 *
 * A "streak" is days in a row (ending today or yesterday) on which the student spent at least 15 minutes on the platform.
 * (If the study-time table is not set up yet, it falls back to days with a mock test, Question of the Day answer,
 * revision sheet or paper.) Students with no activity at all in the last 30 days are not ranked.
 * The same points always give the same rank.
 */

export const STREAK_BONUS_PER_DAY = 2;
export const STREAK_BONUS_CAP = 20;
const AVG_WINDOW_DAYS = 30;
const AVG_WEIGHT = 0.5;
const ACTIVE_DAY_CAP = 30;
const TEST_POINTS = 2;
const TEST_CAP = 10;
const QOTD_CAP = 10;
const REVISION_CAP = 5;
const PAPER_CAP = 5;
const STREAK_LOOKBACK_DAYS = 60;
const DAY = 86_400_000;
const IST_OFFSET = 5.5 * 60 * 60 * 1000;
const BOARD_SIZE = 300; // the page shows a few rows around the student and reveals more with the arrows

export type LeaderEntry = {
  rank: number;
  id: string;
  name: string;
  points: number;
  avg: number;
  streak: number;
  attempts: number;
  activeDays: number;
  section: string;
  isMe: boolean;
};

export type LeaderboardData = {
  classLevel: 10 | 12;
  section: string;
  sections: string[];
  sectionBoard: LeaderEntry[];
  classBoard: LeaderEntry[];
  sectionSize: number;
  classSize: number;
  me: LeaderEntry | null;
  sectionRank: number | null;
  classRank: number | null;
  formula: { perDay: number; cap: number; windowDays: number };
  /** Seconds the viewer has spent on the platform today (India time), and the goal that counts the day toward the streak. */
  todaySeconds: number;
  goalSeconds: number;
};

type StudentRow = { id: string; full_name: string | null; class_level: number | null; section: string | null };
type AttemptRow = { student_id: string; percentage: number | string | null; submitted_at: string };
type DailyRow = { student_id: string; submitted_date: string };
export type StudyTimeRow = { student_id: string; activity_date: string; seconds: number };
export type ActivityRow = { student_id: string; kind: "revision" | "paper"; item_key: string; activity_date: string };

const istDay = (t: number) => new Date(t + IST_OFFSET).toISOString().slice(0, 10);

/** Days in a row ending today or yesterday (India time) that appear in `days` (a set of YYYY-MM-DD). */
export function streakFromDays(days: Set<string>, now = Date.now()): number {
  let t = now;
  if (!days.has(istDay(t))) t -= DAY;
  let n = 0;
  while (days.has(istDay(t))) {
    n += 1;
    t -= DAY;
  }
  return n;
}

export const streakBonus = (streak: number) => Math.min(streak * STREAK_BONUS_PER_DAY, STREAK_BONUS_CAP);

/** "Asha Kumar" becomes "Asha K." for other students. */
export function shortName(full: string | null | undefined) {
  const parts = (full ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Student";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

function rankEntries(entries: Omit<LeaderEntry, "rank">[]): LeaderEntry[] {
  const sorted = [...entries].sort(
    (a, b) => b.points - a.points || b.avg - a.avg || b.streak - a.streak || a.name.localeCompare(b.name)
  );
  let rank = 0;
  let prev: number | null = null;
  return sorted.map((e, i) => {
    if (prev === null || e.points !== prev) rank = i + 1;
    prev = e.points;
    return { ...e, rank };
  });
}

/** Top of the board, plus the viewer's own row if they are further down. */
function trim(board: LeaderEntry[], meId: string | null): LeaderEntry[] {
  const top = board.slice(0, BOARD_SIZE);
  const mine = meId ? board.find((e) => e.id === meId) : undefined;
  return mine && !top.includes(mine) ? [...top, mine] : top;
}

export function buildLeaderboard(
  students: StudentRow[],
  attempts: AttemptRow[],
  daily: DailyRow[],
  activity: ActivityRow[],
  opts: { classLevel: 10 | 12; section: string; meId: string | null; fullNames: boolean; focus?: StudyTimeRow[] | null },
  now = Date.now()
): LeaderboardData {
  const avgSince = now - AVG_WINDOW_DAYS * DAY;
  const level = students.filter((s) => (s.class_level ?? 10) === opts.classLevel);
  const secOf = (s: StudentRow) => (s.section ?? "A").trim().toUpperCase() || "A";

  const attemptsBy = new Map<string, AttemptRow[]>();
  for (const a of attempts) {
    const l = attemptsBy.get(a.student_id) ?? [];
    l.push(a);
    attemptsBy.set(a.student_id, l);
  }
  const dailyBy = new Map<string, DailyRow[]>();
  for (const d of daily) {
    const l = dailyBy.get(d.student_id) ?? [];
    l.push(d);
    dailyBy.set(d.student_id, l);
  }

  const activityBy = new Map<string, ActivityRow[]>();
  for (const a of activity) {
    const l = activityBy.get(a.student_id) ?? [];
    l.push(a);
    activityBy.set(a.student_id, l);
  }

  // Days a student reached the time goal. Only used when the study-time table exists (focus is not null).
  const focusDays = new Map<string, Set<string>>();
  for (const f of opts.focus ?? []) {
    if (f.seconds < STREAK_GOAL_SECONDS) continue;
    const set = focusDays.get(f.student_id) ?? new Set<string>();
    set.add(f.activity_date.slice(0, 10));
    focusDays.set(f.student_id, set);
  }

  const rows: Omit<LeaderEntry, "rank">[] = [];
  for (const s of level) {
    const mine = attemptsBy.get(s.id) ?? [];
    const recent = mine.filter((a) => Date.parse(a.submitted_at) >= avgSince);
    const sinceDay = istDay(avgSince);
    const dailyRecent = (dailyBy.get(s.id) ?? []).filter((d) => d.submitted_date.slice(0, 10) >= sinceDay);
    const activityRecent = (activityBy.get(s.id) ?? []).filter((a) => a.activity_date.slice(0, 10) >= sinceDay);
    // Someone who only answers the daily question or reads revision sheets is still showing up, so they are ranked too.
    if (recent.length === 0 && dailyRecent.length === 0 && activityRecent.length === 0) continue;
    const days = new Set<string>();
    mine.forEach((a) => days.add(istDay(Date.parse(a.submitted_at))));
    (dailyBy.get(s.id) ?? []).forEach((d) => days.add(d.submitted_date.slice(0, 10)));
    (activityBy.get(s.id) ?? []).forEach((a) => days.add(a.activity_date.slice(0, 10)));
    const streak = streakFromDays(opts.focus ? (focusDays.get(s.id) ?? new Set<string>()) : days, now);
    const avg = recent.length ? recent.reduce((t, a) => t + (Number(a.percentage) || 0), 0) / recent.length : 0;
    const activeDays = new Set<string>();
    recent.forEach((a) => activeDays.add(istDay(Date.parse(a.submitted_at))));
    dailyRecent.forEach((d) => activeDays.add(d.submitted_date.slice(0, 10)));
    activityRecent.forEach((a) => activeDays.add(a.activity_date.slice(0, 10)));
    const revisions = new Set(activityRecent.filter((a) => a.kind === "revision").map((a) => a.item_key)).size;
    const papers = new Set(activityRecent.filter((a) => a.kind === "paper").map((a) => a.item_key)).size;
    const points =
      avg * AVG_WEIGHT +
      streakBonus(streak) +
      Math.min(activeDays.size, ACTIVE_DAY_CAP) +
      Math.min(recent.length * TEST_POINTS, TEST_CAP) +
      Math.min(dailyRecent.length, QOTD_CAP) +
      Math.min(revisions, REVISION_CAP) +
      Math.min(papers, PAPER_CAP);
    const isMe = s.id === opts.meId;
    rows.push({
      id: s.id,
      name: opts.fullNames || isMe ? (s.full_name?.trim() || "Student") : shortName(s.full_name),
      points: Math.round(points),
      avg: Math.round(avg),
      streak,
      attempts: recent.length,
      activeDays: activeDays.size,
      section: secOf(s),
      isMe,
    });
  }

  const classBoard = rankEntries(rows);
  const sectionBoard = rankEntries(rows.filter((r) => r.section === opts.section));
  const me = classBoard.find((e) => e.id === opts.meId) ?? null;
  const sections = [...new Set(level.map(secOf))].sort();

  return {
    classLevel: opts.classLevel,
    section: opts.section,
    sections,
    sectionBoard: trim(sectionBoard, opts.meId),
    classBoard: trim(classBoard, opts.meId),
    sectionSize: sectionBoard.length,
    classSize: classBoard.length,
    me,
    sectionRank: sectionBoard.find((e) => e.id === opts.meId)?.rank ?? null,
    classRank: me?.rank ?? null,
    formula: { perDay: STREAK_BONUS_PER_DAY, cap: STREAK_BONUS_CAP, windowDays: AVG_WINDOW_DAYS },
    todaySeconds: opts.meId
      ? ((opts.focus ?? []).find((f) => f.student_id === opts.meId && f.activity_date.slice(0, 10) === istToday(now))?.seconds ?? 0)
      : 0,
    goalSeconds: STREAK_GOAL_SECONDS,
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-/i;

/** The database sends at most 1000 rows per request, so read page after page until a page comes back short. */
async function fetchAll<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>
): Promise<T[]> {
  const size = 1000;
  const out: T[] = [];
  for (let from = 0; from < 100_000; from += size) {
    const { data, error } = await page(from, from + size - 1);
    if (error) throw new HttpError(500, `Could not load rankings: ${error.message}`);
    out.push(...(data ?? []));
    if (!data || data.length < size) break;
  }
  return out;
}

export async function handleLeaderboard(req: BackendRequest): Promise<BackendResponse> {
  try {
    if (req.method.toUpperCase() !== "GET") return fail(405, "Method not allowed.");
    const user = await verifyStudentToken(bearerToken(req.headers["authorization"]));
    if (!backendSupabaseConfigured) throw new HttpError(503, "Backend database is not configured.");
    const db = getSupabaseAdmin();
    const staff = user.role === "teacher" || user.role === "admin";

    // A real student always sees their own class and section. Staff (and the local test student) choose.
    let classLevel: 10 | 12 = req.query?.classLevel === "12" ? 12 : 10;
    let section = (req.query?.section ?? "").trim().toUpperCase();
    let meId: string | null = null;
    if (!staff && UUID.test(user.userId)) {
      const { data, error } = await db
        .from("profiles")
        .select("class_level, section")
        .eq("id", user.userId)
        .maybeSingle();
      if (error) throw new HttpError(500, `Could not read your profile: ${error.message}`);
      classLevel = data?.class_level === 12 ? 12 : 10;
      section = String(data?.section ?? "A").trim().toUpperCase() || "A";
      meId = user.userId;
    }

    const sinceDays = new Date(Date.now() - STREAK_LOOKBACK_DAYS * DAY);
    const [students, attempts, daily, activity, focus] = await Promise.all([
      fetchAll<StudentRow>((from, to) =>
        db
          .from("profiles")
          .select("id, full_name, class_level, section")
          .eq("role", "student")
          .eq("is_suspended", false)
          .eq("class_level", classLevel)
          .order("id")
          .range(from, to)
      ),
      fetchAll<AttemptRow & { id: string }>((from, to) =>
        db
          .from("test_attempts")
          .select("id, student_id, percentage, submitted_at")
          .gte("submitted_at", sinceDays.toISOString())
          .order("id")
          .range(from, to)
      ),
      fetchAll<DailyRow & { id: string }>((from, to) =>
        db
          .from("daily_attempts")
          .select("id, student_id, submitted_date")
          .gte("submitted_date", sinceDays.toISOString().slice(0, 10))
          .order("id")
          .range(from, to)
      ),
      // study_activity may not exist yet on an older database; ranking then simply ignores it.
      fetchAll<ActivityRow & { id: string }>((from, to) =>
        db
          .from("study_activity")
          .select("id, student_id, kind, item_key, activity_date")
          .gte("activity_date", sinceDays.toISOString().slice(0, 10))
          .order("id")
          .range(from, to)
      ).catch(() => [] as (ActivityRow & { id: string })[]),
      // study_time may not exist yet: null then means "use the older streak rule".
      fetchAll<StudyTimeRow>((from, to) =>
        db
          .from("study_time")
          .select("student_id, activity_date, seconds")
          .gte("activity_date", sinceDays.toISOString().slice(0, 10))
          .order("student_id")
          .order("activity_date")
          .range(from, to)
      ).catch(() => null),
    ]);
    if (!section) section = (students[0]?.section ?? "A").trim().toUpperCase() || "A";

    return ok(buildLeaderboard(students, attempts, daily, activity, { classLevel, section, meId, fullNames: staff, focus }));
  } catch (err) {
    return toResponse(err);
  }
}
