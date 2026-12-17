import { randomInt } from "node:crypto";
import {
  backendSupabaseConfigured,
  getSupabaseAdmin,
  HttpError,
} from "../config/supabaseAdmin";
import { AUTO_SUSPENDED_BY, autoReason, MAX_MOCK_WARNINGS } from "../config/suspension";
import { applySuspension } from "./suspension";
import { asObject, authenticate, fail, ok, toResponse, type BackendRequest, type BackendResponse } from "./http";

/*
 * Server-side control of a mock-test attempt.
 *
 *   start      create the attempt (or resume the open one): question order in the teacher's order, a
 *              server-clock deadline, zero violations
 *   violation  the student left full screen: reshuffle the order and add one warning. The third warning in one
 *              attempt suspends the account automatically (config/suspension.ts)
 *   close      the test was handed in: the row is kept as history (submitted_at)
 *
 * The browser only displays what the server says. A student can no longer edit the order or the warning
 * count in local storage. The one thing the server cannot see is the browser's own full-screen event,
 * so the browser still reports it; every report is counted and reshuffled here.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-/i;
const VIOLATION_DEBOUNCE_MS = 800;

export type SessionState = {
  order: string[];
  violations: number;
  startedAt: string;
  endsAt: string;
  serverNow: string;
  serverSide: true;
  /** Set when this warning was the last one allowed: the account is now suspended and this is why. */
  suspended?: { reason: string };
};

type Row = {
  id?: string;
  question_order: string[];
  violations: number;
  started_at: string;
  ends_at: string;
  last_violation_at: string | null;
};

/**
 * Fisher-Yates with a cryptographic source. With `avoid` (the order shown until now) the result is a
 * derangement of it: every question number gets a different question than before, so a student who
 * stays on the same number always meets a new question there.
 */
export function shuffleOrder(ids: string[], avoid?: string[]): string[] {
  if (ids.length < 2) return [...ids];
  const prev = avoid && avoid.length === ids.length ? avoid : null;
  for (let attempt = 0; attempt < 60; attempt++) {
    const a = [...ids];
    for (let i = a.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    if (!prev ? a.some((id, i) => id !== ids[i]) : a.every((id, i) => id !== prev[i])) return a;
  }
  // Very unlikely: slide the previous order along by a random step, which always moves every question.
  const base = prev ?? ids;
  const step = 1 + randomInt(base.length - 1);
  return base.map((_, i) => base[(i + step) % base.length]);
}

const sameSet = (a: string[], b: string[]) => a.length === b.length && [...a].sort().join() === [...b].sort().join();

// Dev-only accounts (001/002/003) have no database row, so their attempts live in memory here.
const memory = new Map<string, Row>();
const keyOf = (userId: string, testId: string) => `${userId}:${testId}`;

function toState(row: Row, now = Date.now()): SessionState {
  return {
    order: row.question_order,
    violations: row.violations,
    startedAt: row.started_at,
    endsAt: row.ends_at,
    serverNow: new Date(now).toISOString(),
    serverSide: true,
  };
}

async function loadTest(testId: string): Promise<{ ids: string[]; minutes: number }> {
  const db = getSupabaseAdmin();
  const [{ data: test, error: tErr }, { data: tq, error: qErr }] = await Promise.all([
    db.from("tests").select("duration_minutes, is_published").eq("id", testId).maybeSingle(),
    db.from("test_questions").select("question_id, question_order").eq("test_id", testId).order("question_order", { ascending: true }),
  ]);
  if (tErr) throw new HttpError(500, `Could not read the test: ${tErr.message}`);
  if (qErr) throw new HttpError(500, `Could not read the questions: ${qErr.message}`);
  if (!test || !test.is_published) throw new HttpError(404, "Test not found.");
  const ids = (tq ?? []).map((r) => String(r.question_id));
  if (ids.length === 0) throw new HttpError(404, "This test has no questions.");
  return { ids, minutes: Number(test.duration_minutes) || 15 };
}

async function openRow(userId: string, testId: string): Promise<Row | null> {
  if (!UUID.test(userId)) return memory.get(keyOf(userId, testId)) ?? null;
  const { data, error } = await getSupabaseAdmin()
    .from("test_sessions")
    .select("id, question_order, violations, started_at, ends_at, last_violation_at")
    .eq("student_id", userId)
    .eq("test_id", testId)
    .is("submitted_at", null)
    .maybeSingle();
  if (error) throw new HttpError(503, `Test sessions are not ready: ${error.message}`);
  return (data as Row | null) ?? null;
}

async function createRow(userId: string, testId: string, ids: string[], minutes: number): Promise<Row> {
  const now = Date.now();
  const row: Row = {
    question_order: ids,
    violations: 0,
    started_at: new Date(now).toISOString(),
    ends_at: new Date(now + minutes * 60_000).toISOString(),
    last_violation_at: null,
  };
  if (!UUID.test(userId)) {
    memory.set(keyOf(userId, testId), row);
    return row;
  }
  const db = getSupabaseAdmin();
  // A finished or expired attempt must not block a new one.
  await db
    .from("test_sessions")
    .update({ submitted_at: new Date(now).toISOString() })
    .eq("student_id", userId)
    .eq("test_id", testId)
    .is("submitted_at", null);
  const { data, error } = await db
    .from("test_sessions")
    .insert({ student_id: userId, test_id: testId, question_order: ids, ends_at: row.ends_at })
    .select("id, question_order, violations, started_at, ends_at, last_violation_at")
    .single();
  if (error) throw new HttpError(503, `Could not start the test session: ${error.message}`);
  return data as Row;
}

export async function startSession(userId: string, testId: string): Promise<SessionState> {
  const { ids, minutes } = await loadTest(testId);
  let row = await openRow(userId, testId);
  const stale = row && (Date.parse(row.ends_at) <= Date.now() || !sameSet(row.question_order, ids));
  if (!row || stale) row = await createRow(userId, testId, ids, minutes);
  return toState(row);
}

async function titleOf(testId: string): Promise<string | undefined> {
  try {
    const { data } = await getSupabaseAdmin().from("tests").select("title").eq("id", testId).maybeSingle();
    return data?.title ? String(data.title) : undefined;
  } catch {
    return undefined;
  }
}

export async function recordViolation(userId: string, testId: string): Promise<SessionState> {
  const row = await openRow(userId, testId);
  if (!row || Date.parse(row.ends_at) <= Date.now()) throw new HttpError(404, "No test is in progress.");
  const now = Date.now();
  // The same exit can raise two browser events: count it once.
  if (row.last_violation_at && now - Date.parse(row.last_violation_at) < VIOLATION_DEBOUNCE_MS) return toState(row, now);

  const next: Row = {
    ...row,
    question_order: shuffleOrder(row.question_order, row.question_order),
    violations: row.violations + 1,
    last_violation_at: new Date(now).toISOString(),
  };
  if (!UUID.test(userId)) {
    memory.set(keyOf(userId, testId), next);
    return toState(next, now);
  }
  const { error } = await getSupabaseAdmin()
    .from("test_sessions")
    .update({
      question_order: next.question_order,
      violations: next.violations,
      last_violation_at: next.last_violation_at,
    })
    .eq("id", row.id!);
  if (error) throw new HttpError(503, `Could not record the warning: ${error.message}`);
  const state = toState(next, now);
  if (next.violations >= MAX_MOCK_WARNINGS) {
    const reason = autoReason(await titleOf(testId));
    try {
      await applySuspension(userId, { suspended: true, reason, by: AUTO_SUSPENDED_BY });
      state.suspended = { reason };
    } catch (err) {
      console.error("Automatic suspension failed", err);
    }
  }
  return state;
}

/** Called after a successful submit. Never throws: a missing table must not break handing in a test. */
export async function closeSession(userId: string, testId: string): Promise<void> {
  try {
    if (!UUID.test(userId)) {
      memory.delete(keyOf(userId, testId));
      return;
    }
    if (!backendSupabaseConfigured) return;
    await getSupabaseAdmin()
      .from("test_sessions")
      .update({ submitted_at: new Date().toISOString() })
      .eq("student_id", userId)
      .eq("test_id", testId)
      .is("submitted_at", null);
  } catch {
    /* history is best effort */
  }
}

/**
 * POST /api/mocks/session   { testId, action: "start" | "violation" }
 * Returns the question order, the warning count and the deadline, all decided by the server.
 */
export async function handleMockSession(req: BackendRequest): Promise<BackendResponse> {
  try {
    if (req.method.toUpperCase() !== "POST") return fail(405, "Method not allowed.");
    const user = await authenticate(req);
    if (user.role !== "student") return fail(403, "Only students take tests.");
    if (!backendSupabaseConfigured) throw new HttpError(503, "Backend database is not configured.");
    const body = asObject(req.body);
    const testId = typeof body.testId === "string" ? body.testId.trim() : "";
    if (!UUID.test(testId)) return fail(400, "A valid test id is required.");

    if (body.action === "violation") return ok(await recordViolation(user.userId, testId));
    if (body.action === "start" || body.action === undefined) return ok(await startSession(user.userId, testId));
    return fail(400, "Unknown action.");
  } catch (err) {
    return toResponse(err);
  }
}
