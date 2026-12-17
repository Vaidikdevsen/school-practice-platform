import type { Attempt } from "./types";

/** XP is simply 10 points for every mark earned across all tests. */
export const xpOf = (attempts: Attempt[]) => attempts.reduce((sum, a) => sum + a.result.earned * 10, 0);

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** Days in a row, ending today or yesterday, with at least one submitted test. */
export function streakOf(attempts: Attempt[], today = new Date()) {
  const days = new Set(attempts.map((a) => dayKey(new Date(a.submittedAt))));
  const d = new Date(today);
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let streak = 0;
  while (days.has(dayKey(d))) {
    streak += 1;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export const averageOf = (attempts: Attempt[]) =>
  attempts.length === 0 ? null : Math.round(attempts.reduce((s, a) => s + a.result.percentage, 0) / attempts.length);