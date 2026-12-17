import { getCached, setCached, swrFetch } from "./clientCache";

export type Paper = {
  id: string;
  title: string;
  classLevel: 10 | 12;
  subject: string;
  subjectSlug: string;
  year: number;
  /** Not sent by /api/pyqs any more; open a paper through /api/pyqs/view with its id. */
  storagePath?: string;
};

const PAPERS_CACHE_KEY = "pyqs:list";

/**
 * Synchronously returns cached papers so the Previous-year papers page renders immediately
 * when revisited within 2-3+ minutes.
 */
export function getCachedPapers(): Paper[] | null {
  return getCached<Paper[]>(PAPERS_CACHE_KEY);
}

/**
 * Returns cached papers immediately (if available) and syncs with `/api/pyqs` in the background.
 * When `onUpdate` is provided, it is called as soon as the server sync completes with updated papers.
 */
export async function fetchPapers(onUpdate?: (papers: Paper[]) => void): Promise<Paper[]> {
  return swrFetch<Paper[]>(
    PAPERS_CACHE_KEY,
    async () => {
      const res = await fetch("/api/pyqs");
      if (!res.ok) throw new Error("Could not load the papers. Please try again.");
      const data = (await res.json()) as { papers: Paper[] };
      return Array.isArray(data.papers) ? data.papers : [];
    },
    {
      ttlMs: 3 * 60 * 1000,
      staleTtlMs: 30 * 60 * 1000,
      onUpdate,
    }
  );
}

/**
 * Reads or caches a signed PYQ PDF URL (cached for 5 minutes since signed links last 10 minutes).
 */
export function getCachedSignedPaper(paperId: string): { title: string; signedUrl: string } | null {
  return getCached<{ title: string; signedUrl: string }>(`pyqs:signed:${paperId}`);
}

export function setCachedSignedPaper(paperId: string, data: { title: string; signedUrl: string }) {
  setCached(`pyqs:signed:${paperId}`, data, {
    ttlMs: 5 * 60 * 1000,
    staleTtlMs: 3 * 60 * 1000,
  });
}
