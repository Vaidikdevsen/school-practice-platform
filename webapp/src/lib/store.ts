import type { Attempt } from "./types";

/*
 * Temporary storage of test attempts in this browser only (non-sensitive data).
 * Replace with the backend `submit_test` / `get_result` calls later.
 */

const key = (userId: string) => `boardprep.attempts.${userId}`;

export function loadAttempts(userId: string): Attempt[] {
  try {
    const raw = localStorage.getItem(key(userId));
    return raw ? (JSON.parse(raw) as Attempt[]) : [];
  } catch {
    return [];
  }
}

export function saveAttempt(userId: string, attempt: Attempt) {
  try {
    const all = loadAttempts(userId);
    localStorage.setItem(key(userId), JSON.stringify([attempt, ...all].slice(0, 50)));
  } catch {
    /* storage unavailable: result page will say it could not be found */
  }
}

export function getAttempt(userId: string, id: string): Attempt | null {
  return loadAttempts(userId).find((a) => a.id === id) ?? null;
}
