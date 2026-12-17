/*
 * Shared by the server and the browser: the rules for suspending an account.
 * Three warnings in one mock test and the account is suspended automatically. An admin or a teacher can also suspend
 * an account, but must write the reason, so the student can be told why when they try to sign in.
 */
export const MAX_MOCK_WARNINGS = 3;
export const MIN_REASON_LENGTH = 5;
export const MAX_REASON_LENGTH = 300;

export type SuspensionInfo = {
  suspended: boolean;
  reason: string | null;
  by: string | null;
  at: string | null;
};

/** The written reason, tidied up, or null when it is too short or too long to accept. */
export function cleanReason(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const text = raw.replace(/\s+/g, " ").trim();
  return text.length >= MIN_REASON_LENGTH && text.length <= MAX_REASON_LENGTH ? text : null;
}

export const AUTO_SUSPENDED_BY = "BoardPrep (automatic)";

export const autoReason = (testTitle?: string) =>
  `You left full screen ${MAX_MOCK_WARNINGS} times during a mock test${testTitle ? ` ("${testTitle}")` : ""}. ` +
  `${MAX_MOCK_WARNINGS} warnings means an automatic suspension.`;
