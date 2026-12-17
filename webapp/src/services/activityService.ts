import { backendSupabaseConfigured, getSupabaseAdmin } from "../config/supabaseAdmin";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ActivityKind = "revision" | "paper";

/**
 * Notes that a student opened a revision sheet or a paper today (once per item per day).
 * Best effort: a failure here must never stop the student from opening their file, so errors are swallowed.
 */
export async function recordStudyActivity(userId: string, kind: ActivityKind, itemKey: string): Promise<void> {
  try {
    if (!backendSupabaseConfigured || !UUID.test(userId)) return;
    const key = itemKey.trim().slice(0, 200);
    if (!key) return;
    await getSupabaseAdmin()
      .from("study_activity")
      .upsert(
        { student_id: userId, kind, item_key: key },
        { onConflict: "student_id,kind,item_key,activity_date", ignoreDuplicates: true }
      );
  } catch {
    /* the table may not exist yet on an older database; ranking just ignores it */
  }
}
