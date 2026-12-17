"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";
import CardDoodle from "@/components/CardDoodle";
import { useSession } from "@/components/session";
import { useClassChoice, useTeacherSubject } from "@/components/teacher/teacher";
import { subjects as allSubjects } from "@/data/contentMeta";
import {
  deleteRevisionSheet,
  fetchRevisionSheets,
  loadLocalCustomRevisionSheets,
  uploadRevisionSheet,
  type RevisionSheetItem,
} from "@/lib/revisionClient";

export default function RevisionUploadPage() {
  const session = useSession();
  const { sel } = useClassChoice();
  const teacherSubject = useTeacherSubject();
  const basePrefix = "/teacher";

  // Class level: strictly Class 10 or Class 12 (no section option — given to all students of the class)
  const [classLevel, setClassLevel] = useState<10 | 12>(() =>
    sel.startsWith("12") ? 12 : 10
  );

  const classSubjects = useMemo(
    () => allSubjects.filter((s) => s.classLevel === classLevel),
    [classLevel]
  );

  const defaultSubjectForClass = useMemo(() => {
    const teacherSubj = teacherSubject.toLowerCase();
    const matched = classSubjects.find(
      (s) =>
        s.name.toLowerCase().includes(teacherSubj) ||
        teacherSubj.includes(s.name.toLowerCase())
    );
    return matched ?? classSubjects[0];
  }, [classSubjects, teacherSubject]);

  // Revision Sheet PDF Upload State
  const [revTitle, setRevTitle] = useState("");
  const [revSubjectId, setRevSubjectId] = useState<string>(
    () => defaultSubjectForClass?.id ?? "maths-10"
  );
  const currentRevSubject = useMemo(
    () => classSubjects.find((s) => s.id === revSubjectId) ?? classSubjects[0],
    [classSubjects, revSubjectId]
  );
  const [revChapterSlug, setRevChapterSlug] = useState<string>(
    () => currentRevSubject?.chapters?.[0]?.id ?? "linear-equations"
  );
  const [revPdfFile, setRevPdfFile] = useState<File | null>(null);
  const [revSubmitting, setRevSubmitting] = useState(false);
  const [revError, setRevError] = useState<string | null>(null);
  const [revSuccess, setRevSuccess] = useState<string | null>(null);
  const [lastUploadedSheet, setLastUploadedSheet] = useState<RevisionSheetItem | null>(null);
  const [uploadedSheets, setUploadedSheets] = useState<RevisionSheetItem[]>([]);
  const [deleteCandidate, setDeleteCandidate] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync Revision Sheet Subject & Chapter when classLevel changes
  useEffect(() => {
    const validSubj = classSubjects.find((s) => s.id === revSubjectId);
    const nextSubj = validSubj ?? defaultSubjectForClass ?? classSubjects[0];
    if (nextSubj && nextSubj.id !== revSubjectId) {
      setRevSubjectId(nextSubj.id);
      setRevChapterSlug(nextSubj.chapters?.[0]?.id ?? "");
    }
  }, [classLevel, classSubjects, defaultSubjectForClass, revSubjectId]);

  useEffect(() => {
    if (currentRevSubject) {
      const hasChap = currentRevSubject.chapters.some((c) => c.id === revChapterSlug);
      if (!hasChap && currentRevSubject.chapters[0]) {
        setRevChapterSlug(currentRevSubject.chapters[0].id);
      }
    }
  }, [currentRevSubject, revChapterSlug]);

  const loadRevisionSheetsList = async () => {
    setUploadedSheets(loadLocalCustomRevisionSheets());
    try {
      const customSheets = await fetchRevisionSheets({ onlyCustom: true }, (synced) => {
        setUploadedSheets(synced);
      });
      setUploadedSheets(customSheets);
    } catch {
      // Local custom sheets are already displayed
    }
  };

  useEffect(() => {
    const local = loadLocalCustomRevisionSheets();
    if (local && local.length > 0) setUploadedSheets(local);
    void loadRevisionSheetsList();
  }, []);

  async function handleUploadRevisionSheet(e: React.FormEvent) {
    e.preventDefault();
    setRevError(null);
    setRevSuccess(null);

    const matchedChap = currentRevSubject?.chapters.find((c) => c.id === revChapterSlug);
    const defaultTitle = matchedChap
      ? `${matchedChap.name} Revision Sheet`
      : "Revision Sheet";
    const finalTitle = revTitle.trim() || defaultTitle;

    if (!revPdfFile) {
      setRevError("Please select a PDF file (.pdf) to upload.");
      return;
    }

    setRevSubmitting(true);
    try {
      const created = await uploadRevisionSheet({
        title: finalTitle,
        classLevel,
        subjectId: currentRevSubject?.id ?? revSubjectId,
        chapterSlug: revChapterSlug,
        chapterName: matchedChap?.name ?? finalTitle,
        file: revPdfFile,
      });

      setLastUploadedSheet(created);
      setRevSuccess("Uploaded successfully.");
      setRevTitle("");
      setRevPdfFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      await loadRevisionSheetsList();
    } catch (err: any) {
      setRevError(err?.message || "Could not upload revision sheet PDF.");
    } finally {
      setRevSubmitting(false);
    }
  }

  async function handleDeleteRevisionSheet(id: string) {
    await deleteRevisionSheet(id);
    setUploadedSheets((prev) => prev.filter((s) => s.id !== id));
    if (lastUploadedSheet?.id === id) {
      setLastUploadedSheet(null);
    }
  }

  const classRevisionSheets = uploadedSheets.filter((s) => s.classLevel === classLevel);

  return (
    <div className="tch-sub-stack">
      {/* Switcher Bar between Mock Upload and Revision Sheet Upload */}
      <div className="row" style={{ gap: "0.5rem", marginBottom: "0.25rem", flexWrap: "wrap" }}>
        <Link
          href={`${basePrefix}/mock`}
          className="tch-chip"
          aria-pressed="false"
        >
          <Icon name="upload" size={16} />
          <span>← Switch to Mock Test Upload</span>
        </Link>
        <span
          className="tch-chip"
          aria-pressed="true"
          style={{ cursor: "default", pointerEvents: "none" }}
        >
          <Icon name="revision" size={16} />
          <span>Revision Sheet Upload</span>
        </span>
      </div>

      {/* 1. Upload Revision Sheet PDF to Supabase Bucket REVISION_SHEETS */}
      <section className="card tinted a-sand has-doodle tch-block">
        <CardDoodle name="book" />
        <div className="tch-block-head">
          <span className="offer-ico">
            <Icon name="revision" size={22} />
          </span>
          <div>
            <h2>Add Revision Sheet (PDF)</h2>
            <p className="muted tch-lead">
              Upload a chapter revision sheet PDF for{" "}
              <strong>all students of Class {classLevel}</strong>. Students will view the PDF directly.
            </p>
          </div>
        </div>

        <form onSubmit={handleUploadRevisionSheet} className="stack" style={{ gap: "1rem" }}>
          <div className="tch-slot">
            <label className="tch-label" style={{ marginTop: 0 }}>
              1. Select Class (Assigned to all students of Class {classLevel})
            </label>
            <div
              className="row"
              role="radiogroup"
              aria-label="Revision Sheet Target Class"
              style={{ gap: "0.65rem", flexWrap: "wrap", marginTop: "0.4rem" }}
            >
              {([10, 12] as const).map((cls) => (
                <button
                  key={cls}
                  type="button"
                  className="tch-chip"
                  aria-pressed={classLevel === cls}
                  onClick={() => setClassLevel(cls)}
                >
                  <span>Class {cls}</span>
                  <small className="tch-chip-count">All students</small>
                </button>
              ))}
            </div>
          </div>

          <div className="tch-slot">
            <label className="tch-label" style={{ marginTop: 0 }}>
              2. Subject, Chapter &amp; Title
            </label>

            <div className="tch-up" style={{ marginTop: "0.4rem" }}>
              <div>
                <label className="tch-label" htmlFor="rev-subject">
                  Subject
                </label>
                <select
                  id="rev-subject"
                  className="tch-input"
                  value={currentRevSubject?.id ?? revSubjectId}
                  onChange={(e) => setRevSubjectId(e.target.value)}
                >
                  {classSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} (Class {s.classLevel})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="tch-label" htmlFor="rev-chapter">
                  Chapter
                </label>
                <select
                  id="rev-chapter"
                  className="tch-input"
                  value={revChapterSlug}
                  onChange={(e) => setRevChapterSlug(e.target.value)}
                >
                  {(currentRevSubject?.chapters ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ marginTop: "0.5rem" }}>
              <label className="tch-label" htmlFor="rev-title">
                Revision Sheet Title (optional — defaults to chapter name)
              </label>
              <input
                id="rev-title"
                type="text"
                className="tch-input"
                maxLength={140}
                placeholder={`e.g., Class ${classLevel} ${
                  currentRevSubject?.chapters.find((c) => c.id === revChapterSlug)?.name ??
                  "Chapter"
                } Revision Sheet`}
                value={revTitle}
                onChange={(e) => setRevTitle(e.target.value)}
              />
            </div>
          </div>

          <div className="tch-upload-box">
            <label className="tch-label" htmlFor="up-revision-pdf" style={{ marginTop: 0 }}>
              3. Select Revision Sheet PDF
            </label>
            <input
              ref={fileInputRef}
              id="up-revision-pdf"
              className="tch-file"
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => {
                setRevPdfFile(e.target.files?.[0] ?? null);
                setRevError(null);
              }}
            />
            {revPdfFile && (
              <small className="tch-tag ok">
                Selected PDF: {revPdfFile.name} ({Math.max(1, Math.round(revPdfFile.size / 1024))} KB)
              </small>
            )}
          </div>

          {revError && (
            <div
              className="card"
              role="alert"
              style={{
                borderColor: "var(--copper)",
                background: "rgba(239, 68, 68, 0.08)",
                padding: "0.85rem 1rem",
              }}
            >
              <strong style={{ color: "var(--copper)" }}>{revError}</strong>
            </div>
          )}

          {revSuccess && (
            <div className="tch-answer" role="status">
              <strong>{revSuccess}</strong>
            </div>
          )}

          <div className="row-between" style={{ flexWrap: "wrap", gap: "0.75rem" }}>
            <span className="muted" style={{ fontSize: "0.9rem" }}>
              Target:{" "}
              <strong>Class {classLevel}</strong> ·{" "}
              <strong>{currentRevSubject?.name ?? "Subject"}</strong>
            </span>
            <button
              type="submit"
              className="btn btn-primary tch-send"
              style={{ marginTop: 0 }}
              disabled={revSubmitting}
            >
              {revSubmitting
                ? "Uploading Revision Sheet..."
                : `Upload Revision Sheet for Class ${classLevel}`}
            </button>
          </div>
        </form>

        {/* List of Uploaded Revision Sheets for Selected Class */}
        {classRevisionSheets.length > 0 && (
          <div style={{ marginTop: "1.25rem", paddingTop: "1rem", borderTop: "1px solid var(--line)" }}>
            <h3 style={{ margin: "0 0 0.65rem", fontSize: "1.05rem" }}>
              Uploaded Revision Sheets for Class {classLevel}
            </h3>
            <ul className="tch-list">
              {classRevisionSheets.map((s) => (
                <li key={s.id} className="tch-item">
                  <div>
                    <strong>{s.title}</strong>
                    <span className="tch-class">Class {s.classLevel} · {s.subjectName}</span>
                    <small>
                      Chapter: {s.chapterName}
                    </small>
                  </div>
                  <div className="tch-actions">
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ color: "var(--copper)" }}
                      onClick={() => setDeleteCandidate({ id: s.id, name: s.title })}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Confirmation Warning Modal */}
      {deleteCandidate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-title"
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.45)",
            backdropFilter: "blur(2px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "1rem",
          }}
          onClick={() => !deleting && setDeleteCandidate(null)}
        >
          <div
            className="card tinted a-copper"
            style={{
              maxWidth: "460px",
              width: "100%",
              backgroundColor: "var(--paper, #ffffff)",
              borderRadius: "14px",
              padding: "clamp(1rem, 4vw, 1.5rem)",
              boxShadow: "0 10px 30px rgba(0, 0, 0, 0.25)",
              border: "2px solid var(--copper, #dc2626)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.85rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span className="offer-ico" style={{ color: "var(--copper, #dc2626)" }}>
                  <Icon name="close" size={20} />
                </span>
                <h3 id="confirm-delete-title" style={{ margin: 0, fontSize: "1.2rem", color: "var(--ink, #1f2937)" }}>
                  Confirm Delete
                </h3>
              </div>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ padding: "0.2rem 0.5rem", minHeight: "auto" }}
                onClick={() => !deleting && setDeleteCandidate(null)}
                aria-label="Close"
              >
                <Icon name="close" size={16} />
              </button>
            </div>

            <p style={{ margin: "0 0 1.25rem", fontSize: "1rem", lineHeight: 1.5, color: "var(--ink, #1f2937)" }}>
              Are you sure you want to delete <strong>{deleteCandidate.name}</strong>?
            </p>

            <div className="row" style={{ justifyContent: "flex-end", gap: "0.75rem", flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setDeleteCandidate(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{
                  backgroundColor: "var(--copper, #dc2626)",
                  borderColor: "var(--copper, #dc2626)",
                  color: "#ffffff",
                }}
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  try {
                    await handleDeleteRevisionSheet(deleteCandidate.id);
                  } finally {
                    setDeleting(false);
                    setDeleteCandidate(null);
                  }
                }}
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
