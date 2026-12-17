"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import { getAccessToken } from "@/lib/apiAuth";
import { getCachedSignedPaper, setCachedSignedPaper } from "@/lib/papers";

function ViewerContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const paperId = searchParams?.get("id");

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [title, setTitle] = useState("");
  const [signedUrl, setSignedUrl] = useState("");

  useEffect(() => {
    if (!paperId) {
      setErrorMsg("No paper ID provided.");
      setLoading(false);
      return;
    }

    const cached = getCachedSignedPaper(paperId);
    if (cached) {
      setTitle(cached.title);
      setSignedUrl(cached.signedUrl);
      setLoading(false);
    }

    async function loadPaper() {
      try {
        let token: string | null = null;
        if (supabaseConfigured) {
          try {
            const client = supabase();
            const { data: { session } } = await client.auth.getSession();
            token = session?.access_token ?? null;
          } catch {}
        }
        if (!token) {
          token = await getAccessToken();
        }
        if (!token) {
          throw new Error("You must be signed in to view this question paper.");
        }

        const res = await fetch("/api/pyqs/view", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ paperId }),
        });

        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load paper");

        setTitle(json.title);
        setSignedUrl(json.signedUrl);
        if (paperId && json.signedUrl) {
          setCachedSignedPaper(paperId, { title: json.title, signedUrl: json.signedUrl });
        }
      } catch (err: any) {
        if (!cached) setErrorMsg(err.message || "Failed to load document.");
      } finally {
        setLoading(false);
      }
    }

    loadPaper();
  }, [paperId]);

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
            onClick={() => router.push("/student/pyqs")}
            className="btn btn-ghost"
            style={{ padding: "4px 12px", fontSize: "0.85rem" }}
          >
            ← Back to Papers
          </button>
          <span style={{ color: "var(--yellow)", fontWeight: "bold" }}>•</span>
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
            {title || "Loading paper..."}
          </h2>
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
            Verifying access and loading question paper...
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
              onClick={() => router.push("/student/pyqs")}
              className="btn btn-primary"
            >
              Return to Papers
            </button>
          </div>
        )}

        {!loading && signedUrl && (
          <iframe
            src={`${signedUrl}#view=FitH`}
            style={{
              width: "100%",
              height: "100%",
              border: "none",
              display: "block",
            }}
            title="Question Paper Document"
          />
        )}
      </div>
    </div>
  );
}

export default function PaperViewerPage() {
  return (
    <Suspense
      fallback={
        <div style={{ padding: "2rem", textAlign: "center", color: "var(--ink-muted)" }}>
          Loading viewer...
        </div>
      }
    >
      <ViewerContent />
    </Suspense>
  );
}