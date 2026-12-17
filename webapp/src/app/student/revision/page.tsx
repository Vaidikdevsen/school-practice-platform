import RevisionBrowser from "@/components/RevisionBrowser";
import { listRevision } from "@/lib/revision";

// Read the revision folder on every request so a newly added file shows up without a rebuild.
export const dynamic = "force-dynamic";

export default async function RevisionPage({ searchParams }: { searchParams: Promise<{ chapter?: string; tab?: string }> }) {
  const [{ sheets, videos }, params] = await Promise.all([listRevision(), searchParams]);
  return (
    <RevisionBrowser
      sheets={sheets}
      videos={videos}
      initialChapter={params.chapter ?? ""}
      initialTab={params.tab === "videos" ? "videos" : "sheets"}
    />
  );
}