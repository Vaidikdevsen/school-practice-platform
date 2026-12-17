import { apiCall } from "@/lib/apiAuth";
import type { SessionState } from "@/functions/mockSession";

export type { SessionState };

/** Asks the server for this attempt's question order, warning count and deadline. Null when the server cannot be reached. */
export async function sessionCall(testId: string, action: "start" | "violation"): Promise<SessionState | null> {
  try {
    const s = await apiCall<SessionState>("/api/mocks/session", undefined, { method: "POST", body: { testId, action } });
    return s && Array.isArray(s.order) ? s : null;
  } catch {
    return null;
  }
}

/** The deadline as a time on this computer's clock (the server's clock decides the length, ours only displays it). */
export const deadlineOnThisClock = (s: SessionState) => Date.now() + (Date.parse(s.endsAt) - Date.parse(s.serverNow));
