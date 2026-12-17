"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { loadRevisionSheetOnDemand } from "@/lib/revisionClient";

function RevisionViewerContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const id = searchParams?.get("id") || "";
  const chapterSlug = searchParams?.get("chapter") || "";
  const classLevel = (Number(searchParams?.get("class") || 10) === 12 ? 12 : 10) as 10 | 12;
  const subjectSlug = searchParams?.get("subject") || "";
  const storagePath = searchParams?.get("path") || "";

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [signedUrl, setSignedUrl] = useState("");

  useEffect(() => {
    if (!chapterSlug && !id && !storagePath) {
      setErrorMsg("No revision sheet specified.");
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function loadPdf() {
      try {
        const result = await loadRevisionSheetOnDemand({
          id: id || undefined,
          chapterSlug,
          classLevel,
          subjectSlug,
          storagePath: storagePath || undefined,
        });
        if (cancelled) return;
        setTitle(result.title);
        setSummary(result.summary || "");
        setSignedUrl(result.signedUrl);
      } catch (err: any) {
        if (!cancelled) {
          setErrorMsg(err.message || "Failed to load revision PDF.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadPdf();
    return () => {
      cancelled = true;
    };
  }, [id, chapterSlug, classLevel, subjectSlug, storagePath]);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "calc(100vh - 80px)",
        width: "100%",
        backgroundColor: "var(--navy-deep, #000)",
        color: "var(--ink, #F6E7D6)",
      }}
    >
      {/* Top Bar */}
      <div
        className="row-between"
        style={{
          padding: "0.75rem 1.25rem",
          backgroundColor: "var(--surface, #15110D)",
          borderBottom: "1px solid var(--border, #2E3A2B)",
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", overflow: "hidden" }}>
          <button
            type="button"
            onClick={() => router.push(`/student/revision?chapter=${encodeURIComponent(chapterSlug)}`)}
            className="btn btn-ghost"
            style={{ padding: "4px 12px", fontSize: "0.85rem" }}
          >
            ← Back to Revision
          </button>
          <span style={{ color: "var(--yellow)", fontWeight: "bold" }}>•</span>
          <div style={{ minWidth: 0, overflow: "hidden" }}>
            <h2
              style={{
                margin: 0,
                fontSize: "1rem",
                fontWeight: 600,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {title || "Loading revision sheet..."}
            </h2>
            {summary && (
              <small
                className="muted"
                style={{
                  display: "block",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {summary}
              </small>
            )}
          </div>
        </div>

        {signedUrl && (
          <a
            href={signedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
            style={{ padding: "5px 14px", fontSize: "0.82rem" }}
          >
            Open in New Tab ↗
          </a>
        )}
      </div>

      {/* Main Document Viewer */}
      <div style={{ flex: 1, position: "relative", backgroundColor: "#1e1e1e" }}>
        {loading && (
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
        )}

        {errorMsg && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              height: "100%",
              alignItems: "center",
              justifyContent: "center",
              gap: "1rem",
            }}
          >
            <p style={{ color: "var(--orange)", margin: 0 }}>{errorMsg}</p>
            <button
              type="button"
              onClick={() => router.push("/student/revision")}
              className="btn btn-primary"
            >
              Return to Revision
            </button>
          </div>
        )}

        {!loading && signedUrl && (
          <iframe
            src={signedUrl.startsWith("data:") ? signedUrl : `${signedUrl}#view=FitH`}
            style={{
              width: "100%",
              height: "100%",
              border: "none",
              display: "block",
            }}
            title="Revision Sheet PDF Document"
          />
        )}
      </div>
    </div>
  );
}

export default function RevisionViewerPage() {
  return (
    <Suspense
      fallback={
        <div style={{ padding: "2rem", textAlign: "center", color: "var(--ink-muted)" }}>
          Loading viewer...
        </div>
      }
    >
      <RevisionViewerContent />
    </Suspense>
  );
}
