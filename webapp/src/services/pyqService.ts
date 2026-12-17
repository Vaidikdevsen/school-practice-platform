import { SUBJECTS_BY_CLASS } from "../lib/subjects";
import { getSupabaseAdmin, HttpError, verifyStudentToken } from "../config/supabaseAdmin";
import { serverCache } from "../lib/serverCache";

export type Paper = {
  id: string;
  title: string;
  classLevel: 10 | 12;
  subject: string;
  subjectSlug: string;
  year: number;
  storagePath: string;
};

const SUBJECT_LABELS: Record<string, string> = {
  ...Object.fromEntries(
    [...SUBJECTS_BY_CLASS[10], ...SUBJECTS_BY_CLASS[12]].map((s) => [s.slug, s.name])
  ),
  maths: "Mathematics",
  science: "Science",
  "social-science": "Social Science",
  hindi: "Hindi",
  ai: "Artificial Intelligence",
};

/**
 * Every paper, for the Previous-year papers screen. Titles and years only; the PDF itself needs a signed link.
 * Cached on the server (3 min fresh + 10 min SWR) so the database is not queried on every page visit.
 */
export async function listPapers(): Promise<Paper[]> {
  return serverCache.getOrFetch<Paper[]>(
    "pyqs:list",
    async () => {
      const { data, error } = await getSupabaseAdmin()
        .from("papers")
        .select("id, title, class_level, subject_id, year, storage_path")
        .order("title", { ascending: true });
      if (error) throw error;
      return (data ?? []).map((row) => ({
        id: row.id,
        title: row.title,
        classLevel: row.class_level as 10 | 12,
        subject: SUBJECT_LABELS[row.subject_id] || row.subject_id,
        subjectSlug: String(row.subject_id).toLowerCase(),
        year: row.year,
        storagePath: row.storage_path,
      }));
    },
    {
      ttlMs: 3 * 60 * 1000,
      staleWhileRevalidateMs: 10 * 60 * 1000,
      tags: ["pyqs", "storage"],
    }
  );
}

export class PyqService {
  /**
   * A temporary 10 minute link to a paper in the private PYQS bucket, after checking the student's sign-in.
   * Signed URLs are cached on the server for 5 minutes (well within their 10-minute validity) to offload Supabase Storage.
   */
  static async getSignedPaperUrl(userJwtToken: string, paperId: string) {
    await verifyStudentToken(userJwtToken);

    return serverCache.getOrFetch<{ title: string; signedUrl: string }>(
      `pyqs:signed:${paperId}`,
      async () => {
        const db = getSupabaseAdmin();
        const { data: paper, error: dbErr } = await db
          .from("papers")
          .select("title, storage_path")
          .eq("id", paperId)
          .single();
        if (dbErr || !paper) throw new HttpError(404, "Question paper not found.");

        const { data: signed, error: signErr } = await db.storage
          .from("PYQS")
          .createSignedUrl(paper.storage_path, 600);
        if (signErr || !signed?.signedUrl) {
          throw new HttpError(500, "Could not open the paper. Please try again.");
        }

        return { title: paper.title, signedUrl: signed.signedUrl };
      },
      {
        ttlMs: 5 * 60 * 1000,
        staleWhileRevalidateMs: 2 * 60 * 1000,
        tags: ["pyqs", "storage"],
      }
    );
  }
}
