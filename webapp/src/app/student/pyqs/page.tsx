"use client";

import { useEffect, useState } from "react";
import PaperBrowser from "@/components/PaperBrowser";
import { fetchPapers, getCachedPapers, type Paper } from "@/lib/papers";

export default function PyqPage() {
  const [papers, setPapers] = useState<Paper[] | null>(() => getCachedPapers());
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const cached = getCachedPapers();
    if (cached) setPapers(cached);

    fetchPapers((synced) => {
      if (active) {
        setPapers(synced);
        setError("");
      }
    })
      .then((initialOrFresh) => {
        if (active) setPapers(initialOrFresh);
      })
      .catch((e: unknown) => {
        if (!active) return;
        if (!cached) {
          setError(e instanceof Error ? e.message : "Could not load the papers.");
          setPapers([]);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  if (papers === null) return <div className="skeleton" style={{ height: 260 }} aria-busy="true" />;
  return (
    <>
      {error && <p className="notice" role="alert">{error}</p>}
      <PaperBrowser papers={papers} />
    </>
  );
}
