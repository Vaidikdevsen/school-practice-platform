"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { subjects as contentSubjects } from "@/data/contentMeta";
import { loadGsap } from "@/lib/fx";
import { shouldSkipMotion } from "@/lib/lite";
import type { RevisionItem } from "@/lib/revision";
import {
  getInitialRevisionSheets,
  getRevisionPdfSignedUrl,
  type RevisionSheetItem,
} from "@/lib/revisionClient";

/*
 * Revision sheet shelf: subject tabs on top, a sliding row of chapter cards below,
 * and a PDF-only revision viewer (stored in Supabase bucket REVISION_SHEETS).
 * Students only view the PDF of the revision sheet — no text overview, formula cards, or Q&A overview.
 */
export default function SheetShelf({
  items,
  revisionSheets,
  classLevel,
  kind,
  selectedChapter,
  onSelectChapter,
}: {
  items: RevisionItem[];
  revisionSheets?: RevisionSheetItem[];
  classLevel: 10 | 12;
  kind: "sheets" | "videos";
  selectedChapter?: string;
  onSelectChapter?: (chapterSlug: string) => void;
}) {
  const allSheets = revisionSheets ?? getInitialRevisionSheets({ classLevel });
  const classSheets = allSheets.filter((s) => s.classLevel === classLevel);
  const classItems = items.filter((i) => i.classLevel === classLevel);

  const names = new Set<string>(
    contentSubjects.filter((s) => s.classLevel === classLevel).map((s) => s.name)
  );
  classSheets.forEach((s) => names.add(s.subjectName));
  classItems.forEach((i) => names.add(i.subject));
  const subjects = [...names].sort((a, b) => a.localeCompare(b));

  const matchedSheetForSelected = selectedChapter
    ? classSheets.find((s) => s.chapterSlug === selectedChapter)
    : undefined;

  const firstWithItems =
    matchedSheetForSelected?.subjectName ??
    subjects.find(
      (n) =>
        classSheets.some((s) => s.subjectName === n) ||
        classItems.some((i) => i.subject === n)
    ) ??
    subjects[0] ??
    "";

  const [subject, setSubject] = useState(firstWithItems);
  const [activeSlug, setActiveSlug] = useState<string>(
    matchedSheetForSelected?.chapterSlug ??
      classSheets.find((s) => s.subjectName === firstWithItems)?.chapterSlug ??
      ""
  );
  const [activeId, setActiveId] = useState<string>(
    matchedSheetForSelected?.id ??
      classSheets.find((s) => s.subjectName === firstWithItems)?.id ??
      ""
  );
  const [openingPdf, setOpeningPdf] = useState(false);
  const [pdfSignedUrl, setPdfSignedUrl] = useState<string>("");
  const [loadingPdf, setLoadingPdf] = useState<boolean>(false);

  const rail = useRef<HTMLUListElement>(null);
  const sheetRef = useRef<HTMLElement>(null);

  // Keep subject & active chapter strictly within the student's current classLevel (10 or 12)
  useEffect(() => {
    if (selectedChapter) {
      const target = classSheets.find((s) => s.chapterSlug === selectedChapter);
      if (target) {
        setSubject(target.subjectName);
        setActiveSlug(target.chapterSlug);
        return;
      }
    }
    const validSubject = subjects.includes(subject) ? subject : firstWithItems;
    if (validSubject !== subject) setSubject(validSubject);
    const firstChap = classSheets.find((s) => s.subjectName === validSubject);
    if (
      firstChap &&
      (!activeSlug ||
        !classSheets.some(
          (s) => s.chapterSlug === activeSlug && s.subjectName === validSubject
        ))
    ) {
      setActiveSlug(firstChap.chapterSlug);
    }
  }, [classLevel, selectedChapter, firstWithItems, classSheets.length]);

  const activeSubject = subjects.includes(subject) ? subject : firstWithItems;

  // Build cards strictly for the active subject in the student's class
  const subjectSheets = classSheets.filter(
    (s) => s.classLevel === classLevel && s.subjectName === activeSubject
  );
  const videoCards = classItems
    .filter((i) => i.classLevel === classLevel && i.subject === activeSubject)
    .sort((a, b) => a.chapter.localeCompare(b.chapter));

  const currentSheet: RevisionSheetItem | undefined =
    subjectSheets.find((s) => s.id === activeId) ??
    subjectSheets.find((s) => s.chapterSlug === activeSlug) ??
    subjectSheets[0];

  // Resolve the signed PDF URL from REVISION_SHEETS bucket whenever currentSheet changes
  useEffect(() => {
    let cancelled = false;
    if (!currentSheet || kind !== "sheets") {
      setPdfSignedUrl("");
      setLoadingPdf(false);
      return;
    }

    setLoadingPdf(true);
    getRevisionPdfSignedUrl({
      id: currentSheet.isCustom ? currentSheet.id : undefined,
      chapterSlug: currentSheet.chapterSlug,
      classLevel: currentSheet.classLevel,
      subjectSlug: currentSheet.subjectSlug,
      storagePath: currentSheet.storagePath,
      pdfUrl: currentSheet.pdfUrl,
    })
      .then((url) => {
        if (!cancelled) {
          setPdfSignedUrl(url);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPdfSignedUrl(
            `/revision/cheat-sheets/${currentSheet.classLevel}/${currentSheet.subjectSlug}/${currentSheet.chapterSlug}.pdf`
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingPdf(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    currentSheet?.id,
    currentSheet?.chapterSlug,
    currentSheet?.classLevel,
    currentSheet?.subjectSlug,
    currentSheet?.storagePath,
    currentSheet?.pdfUrl,
    kind,
  ]);

  async function handleOpenPdf(e: React.MouseEvent<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    if (!currentSheet) return;

    e.preventDefault();
    setOpeningPdf(true);

    const staticFallback = `/revision/cheat-sheets/${currentSheet.classLevel}/${currentSheet.subjectSlug}/${currentSheet.chapterSlug}.pdf`;

    try {
      const url =
        pdfSignedUrl ||
        (await getRevisionPdfSignedUrl({
          id: currentSheet.isCustom ? currentSheet.id : undefined,
          chapterSlug: currentSheet.chapterSlug,
          classLevel: currentSheet.classLevel,
          subjectSlug: currentSheet.subjectSlug,
          storagePath: currentSheet.storagePath,
          pdfUrl: currentSheet.pdfUrl,
        }));
      setPdfSignedUrl(url);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch {
      window.open(staticFallback, "_blank", "noopener,noreferrer");
    } finally {
      setOpeningPdf(false);
    }
  }

  useEffect(() => {
    const list = rail.current;
    if (!list || shouldSkipMotion()) return;
    let cancelled = false;
    let ctx: { revert: () => void } | null = null;
    void loadGsap().then(({ gsap }) => {
      if (cancelled || !rail.current) return;
      ctx = gsap.context(() => {
        gsap.from(rail.current!.children, {
          x: 40,
          opacity: 0,
          duration: 0.45,
          stagger: 0.06,
          ease: "power3.out",
          clearProps: "transform,opacity",
        });
      }, rail.current);
    });
    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [activeSubject, kind, classLevel]);

  function handlePickSubject(subName: string) {
    setSubject(subName);
    const firstChap = classSheets.find(
      (s) => s.classLevel === classLevel && s.subjectName === subName
    );
    if (firstChap) {
      setActiveSlug(firstChap.chapterSlug);
      onSelectChapter?.(firstChap.chapterSlug);
    }
  }

  function handlePickChapter(slug: string) {
    setActiveSlug(slug);
    onSelectChapter?.(slug);
    setTimeout(() => {
      sheetRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 60);
  }

  if (subjects.length === 0) return null;
  const noun = kind === "sheets" ? "revision sheets" : "short videos";

  return (
    <section aria-label={`Class ${classLevel} ${noun}`} className="stack" style={{ gap: "1.1rem" }}>
      {/* Subject Tabs (Strictly for the student's current classLevel) */}
      <div className="shelf-tabs" role="tablist" aria-label={`Class ${classLevel} Subjects`}>
        {subjects.map((n) => {
          const countForSub =
            kind === "sheets"
              ? classSheets.filter((s) => s.subjectName === n).length
              : classItems.filter((i) => i.subject === n).length;
          return (
            <button
              key={n}
              type="button"
              role="tab"
              aria-selected={n === activeSubject}
              className={`shelf-tab${n === activeSubject ? " on" : ""}`}
              onClick={() => handlePickSubject(n)}
            >
              {n} ({countForSub})
            </button>
          );
        })}
      </div>

      {/* Horizontal Chapter Note Cards Rail */}
      {kind === "sheets" ? (
        <ul className="shelf-rail" ref={rail}>
          {subjectSheets.length === 0 ? (
            <li>
              <div className="note-card empty">
                <strong>Nothing added yet</strong>
                <small>
                  No Class {classLevel} {noun} for {activeSubject} yet.
                </small>
              </div>
            </li>
          ) : (
            subjectSheets.map((s) => {
              const isSelected = currentSheet?.id === s.id;
              return (
                <li key={`${s.chapterSlug}-${s.id}`}>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    className={`note-card${isSelected ? " active" : ""}`}
                    onClick={() => {
                      setActiveId(s.id);
                      handlePickChapter(s.chapterSlug);
                    }}
                  >
                    <span>
                      <strong>{s.title || s.chapterName}</strong>
                      <br />
                      <small>
                        Class {s.classLevel} • {s.chapterName} • PDF
                      </small>
                    </span>
                    <span className="note-go">{isSelected ? "Viewing PDF ↓" : "View PDF →"}</span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      ) : (
        <ul className="shelf-rail" ref={rail}>
          {videoCards.length === 0 ? (
            <li>
              <div className="note-card empty">
                <strong>Nothing added yet</strong>
                <small>
                  No Class {classLevel} {noun} for {activeSubject} yet.
                </small>
              </div>
            </li>
          ) : (
            videoCards.map((i) => (
              <li key={i.id}>
                <button
                  type="button"
                  className="note-card video"
                  onClick={() => window.open(i.url, "_blank", "noopener,noreferrer")}
                >
                  <span>
                    <strong>{i.title || i.chapter}</strong>
                    <br />
                    <small>Class {i.classLevel} • Short video</small>
                  </span>
                  <span className="note-go">Play →</span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}

      {/* PDF-Only Revision Sheet Viewer (No text overview, formula cards, or Q&A overview) */}
      {kind === "sheets" && currentSheet && currentSheet.classLevel === classLevel && (
        <article
          ref={sheetRef}
          className="card tinted a-sand rev-sheet"
          aria-label={`Class ${currentSheet.classLevel} ${currentSheet.chapterName} revision sheet PDF`}
        >
          <header className="rev-head" style={{ borderBottom: "none", paddingBottom: "0.25rem" }}>
            <div style={{ flex: "1 1 320px" }}>
              <div className="rev-badges">
                <span className="rev-badge">Class {currentSheet.classLevel}</span>
                <span className="rev-badge sage">{currentSheet.subjectName}</span>
                <span className="rev-badge">PDF Revision Sheet</span>
              </div>
              <h2 className="rev-title" style={{ marginBottom: 0 }}>
                {currentSheet.title || currentSheet.chapterName}
              </h2>
            </div>

            <div className="rev-head-actions">
              <a
                href={
                  pdfSignedUrl ||
                  `/revision/cheat-sheets/${currentSheet.classLevel}/${currentSheet.subjectSlug}/${currentSheet.chapterSlug}.pdf`
                }
                onClick={handleOpenPdf}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                aria-label={`Open Class ${currentSheet.classLevel} ${currentSheet.chapterName} PDF`}
              >
                {openingPdf ? "Opening PDF..." : "Open PDF in New Tab ↗"}
              </a>
              <Link
                href={`/student/revision/view?chapter=${encodeURIComponent(
                  currentSheet.chapterSlug
                )}&class=${currentSheet.classLevel}&subject=${encodeURIComponent(
                  currentSheet.subjectSlug
                )}${currentSheet.isCustom ? `&id=${encodeURIComponent(currentSheet.id)}` : ""}${
                  currentSheet.storagePath ? `&path=${encodeURIComponent(currentSheet.storagePath)}` : ""
                }`}
                className="btn btn-ghost"
              >
                Full Screen PDF Viewer
              </Link>
            </div>
          </header>

          {/* Embedded PDF Document Viewer */}
          <div
            style={{
              width: "100%",
              height: "680px",
              borderRadius: "12px",
              overflow: "hidden",
              border: "1px solid var(--line)",
              backgroundColor: "#1e1e1e",
              position: "relative",
            }}
          >
            {loadingPdf ? (
              <div
                style={{
                  display: "flex",
                  height: "100%",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "var(--ink-muted)",
                }}
              >
                Loading revision sheet PDF...
              </div>
            ) : pdfSignedUrl ? (
              <iframe
                src={
                  pdfSignedUrl.startsWith("data:")
                    ? pdfSignedUrl
                    : `${pdfSignedUrl}#view=FitH`
                }
                style={{
                  width: "100%",
                  height: "100%",
                  border: "none",
                  display: "block",
                }}
                title={`${currentSheet.chapterName} Revision Sheet PDF`}
              />
            ) : (
              <div
                style={{
                  display: "flex",
                  height: "100%",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "var(--ink-muted)",
                }}
              >
                Select a revision sheet above to view its PDF.
              </div>
            )}
          </div>
        </article>
      )}
    </section>
  );
}
