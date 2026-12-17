"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getAccessToken } from "@/lib/apiAuth";
import { getCached, invalidateClientCache, swrFetch } from "@/lib/clientCache";
import { useAdminClass } from "@/components/admin/AdminShell";
import Icon from "@/components/Icon";

type RevisionItem = {
  id: string;
  title: string;
  classLevel: 10 | 12;
  subject: string;
  chapterName: string;
  storageBucket: string;
  storagePath: string;
  pdfUrl: string;
  isPublished: boolean;
  hasBrokenLink: boolean;
  createdAt: string;
};

type PyqItem = {
  id: string;
  title: string;
  classLevel: 10 | 12;
  subject: string;
  year: number;
  storageBucket: string;
  storagePath: string;
  pdfUrl: string;
  hasBrokenLink: boolean;
  createdAt: string;
};

type MockTestItem = {
  id: string;
  title: string;
  classLevel: 10 | 12;
  subject: string;
  durationMinutes: number;
  questionCount: number;
  totalMarks: number;
  isPublished: boolean;
  createdAt: string;
};

type OrphanFileItem = {
  id: string;
  bucket: string;
  path: string;
  name: string;
  size: number;
  classLevel: 10 | 12 | null;
  updatedAt: string;
  previewUrl: string;
};

type BrokenLinkItem = {
  id: string;
  itemType: "revision" | "pyq";
  title: string;
  classLevel: 10 | 12;
  subject: string;
  bucket: string;
  storagePath: string;
};

type StorageSummary = {
  totalPdfs: number;
  totalRevisionSheets: number;
  totalPyqs: number;
  totalMockTests: number;
  publishedMockTests: number;
  orphanedFilesCount: number;
  brokenLinksCount: number;
};

type StorageTab = "revision" | "pyq" | "mock" | "orphans";

export default function AdminStoragePage() {
  const { classFilter, setClassFilter } = useAdminClass();
  const [activeTab, setActiveTab] = useState<StorageTab>("revision");
  const [summary, setSummary] = useState<StorageSummary>({
    totalPdfs: 0,
    totalRevisionSheets: 0,
    totalPyqs: 0,
    totalMockTests: 0,
    publishedMockTests: 0,
    orphanedFilesCount: 0,
    brokenLinksCount: 0,
  });
  const [revisionSheets, setRevisionSheets] = useState<RevisionItem[]>([]);
  const [pyqs, setPyqs] = useState<PyqItem[]>([]);
  const [mockTests, setMockTests] = useState<MockTestItem[]>([]);
  const [orphanedFiles, setOrphanedFiles] = useState<OrphanFileItem[]>([]);
  const [brokenLinks, setBrokenLinks] = useState<BrokenLinkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    itemType: "revision" | "pyq" | "mock";
    title: string;
    classLevel: 10 | 12;
    subject: string;
    year?: number;
  }>({
    itemType: "revision",
    title: "",
    classLevel: 10,
    subject: "Mathematics",
  });

  // View-only PDF Preview Modal (#toolbar=0)
  const [previewPdf, setPreviewPdf] = useState<{
    title: string;
    url: string;
    loading: boolean;
  } | null>(null);

  const loadStorageData = useCallback(async (forceNetwork = false) => {
    const cacheKey = `admin:storage:${classFilter}`;
    const applyStorage = (json: {
      summary?: StorageSummary;
      revisionSheets?: RevisionItem[];
      pyqs?: PyqItem[];
      mockTests?: MockTestItem[];
      orphanedFiles?: OrphanFileItem[];
      brokenLinks?: BrokenLinkItem[];
    }) => {
      if (json.summary) setSummary(json.summary);
      setRevisionSheets(json.revisionSheets ?? []);
      setPyqs(json.pyqs ?? []);
      setMockTests(json.mockTests ?? []);
      setOrphanedFiles(json.orphanedFiles ?? []);
      setBrokenLinks(json.brokenLinks ?? []);
      setLoading(false);
    };

    const cached = getCached<Parameters<typeof applyStorage>[0]>(cacheKey);
    if (cached && !forceNetwork) {
      applyStorage(cached);
    } else {
      setLoading(true);
    }
    setError("");

    try {
      if (forceNetwork) invalidateClientCache("admin:storage:");
      const data = await swrFetch(
        cacheKey,
        async () => {
          const token = await getAccessToken();
          const params = new URLSearchParams();
          if (classFilter !== "all") params.set("class_level", classFilter);

          const res = await fetch(`/api/admin/storage?${params.toString()}`, {
            credentials: "same-origin",
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });
          const json = (await res.json().catch(() => ({}))) as {
            summary?: StorageSummary;
            revisionSheets?: RevisionItem[];
            pyqs?: PyqItem[];
            mockTests?: MockTestItem[];
            orphanedFiles?: OrphanFileItem[];
            brokenLinks?: BrokenLinkItem[];
            error?: string;
          };
          if (!res.ok) {
            throw new Error(json.error ?? "Could not load storage audit data.");
          }
          return json;
        },
        {
          ttlMs: 180 * 1000,
          staleTtlMs: 30 * 60 * 1000,
          forceNetwork,
          onUpdate: applyStorage,
        }
      );
      applyStorage(data);
    } catch (e) {
      if (!cached) {
        setError(e instanceof Error ? e.message : "Could not load storage audit data.");
      }
    } finally {
      setLoading(false);
    }
  }, [classFilter]);

  useEffect(() => {
    void loadStorageData();
  }, [loadStorageData]);

  async function openPdfPreview(input: {
    title: string;
    url: string;
    bucket?: string;
    storagePath?: string;
  }) {
    setError("");
    if (!input.bucket || !input.storagePath) {
      setPreviewPdf({ title: input.title, url: input.url, loading: false });
      return;
    }

    setPreviewPdf({ title: input.title, url: "", loading: true });
    try {
      const token = await getAccessToken();
      const params = new URLSearchParams({
        action: "preview",
        bucket: input.bucket,
        path: input.storagePath,
      });
      const res = await fetch(`/api/admin/storage?${params.toString()}`, {
        credentials: "same-origin",
        cache: "no-store",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const json = (await res.json().catch(() => ({}))) as {
        signedUrl?: string;
        error?: string;
      };
      if (!res.ok || !json.signedUrl) {
        throw new Error(json.error ?? "Could not open this PDF preview.");
      }
      setPreviewPdf({ title: input.title, url: json.signedUrl, loading: false });
    } catch (e) {
      setPreviewPdf(null);
      setError(e instanceof Error ? e.message : "Could not open this PDF preview.");
    }
  }

  async function handleSaveEdit(id: string) {
    if (!editDraft.title.trim()) {
      setError("Title is required.");
      return;
    }
    setBusyId(id);
    setError("");
    setNotice("");

    try {
      const token = await getAccessToken();
      const res = await fetch("/api/admin/storage", {
        method: "PATCH",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          id,
          itemType: editDraft.itemType,
          title: editDraft.title.trim(),
          classLevel: editDraft.classLevel,
          subject: editDraft.subject.trim(),
          year: editDraft.year,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? "Failed to update metadata.");
      }
      setEditingId(null);
      setNotice(`Updated metadata for "${editDraft.title.trim()}".`);
      await loadStorageData(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update metadata.");
    } finally {
      setBusyId("");
    }
  }

  async function handleTogglePublish(
    id: string,
    itemType: "mock" | "revision",
    currentPublished: boolean,
    title: string
  ) {
    setBusyId(id);
    setError("");
    setNotice("");

    try {
      const token = await getAccessToken();
      const res = await fetch("/api/admin/storage", {
        method: "PATCH",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          id,
          itemType,
          isPublished: !currentPublished,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? "Failed to toggle publish status.");
      }
      setNotice(
        !currentPublished
          ? `Published "${title}".`
          : `Archived / unpublished "${title}".`
      );
      await loadStorageData(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to toggle publish status.");
    } finally {
      setBusyId("");
    }
  }

  async function handleDeleteItem(params: {
    id: string;
    itemType: "revision" | "pyq" | "mock" | "orphan";
    title: string;
    bucket?: string;
    storagePath?: string;
  }) {
    setBusyId(params.id);
    setError("");
    setNotice("");

    try {
      const token = await getAccessToken();
      const res = await fetch("/api/admin/storage", {
        method: "DELETE",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(params),
      });
      const json = (await res.json().catch(() => ({}))) as {
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error ?? "Failed to delete item.");
      }
      setNotice(json.message ?? `Deleted "${params.title}".`);
      await loadStorageData(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete item.");
    } finally {
      setBusyId("");
    }
  }

  async function handlePurgeOrphans() {
    setBusyId("purge_orphans");
    setError("");
    setNotice("");

    try {
      const token = await getAccessToken();
      const res = await fetch("/api/admin/storage?action=purge_orphans", {
        method: "DELETE",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ action: "purge_orphans" }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error ?? "Failed to purge orphaned files.");
      }
      setNotice(json.message ?? "Purged all orphaned storage files.");
      await loadStorageData(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to purge orphaned files.");
    } finally {
      setBusyId("");
    }
  }

  const q = search.trim().toLowerCase();

  const filteredRevisions = useMemo(
    () =>
      revisionSheets.filter(
        (r) =>
          (classFilter === "all" || String(r.classLevel) === classFilter) &&
          (!q ||
            `${r.title} ${r.subject} ${r.chapterName} ${r.storagePath}`
              .toLowerCase()
              .includes(q))
      ),
    [revisionSheets, classFilter, q]
  );

  const filteredPyqs = useMemo(
    () =>
      pyqs.filter(
        (p) =>
          (classFilter === "all" || String(p.classLevel) === classFilter) &&
          (!q ||
            `${p.title} ${p.subject} ${p.year} ${p.storagePath}`
              .toLowerCase()
              .includes(q))
      ),
    [pyqs, classFilter, q]
  );

  const filteredMocks = useMemo(
    () =>
      mockTests.filter(
        (m) =>
          (classFilter === "all" || String(m.classLevel) === classFilter) &&
          (!q || `${m.title} ${m.subject}`.toLowerCase().includes(q))
      ),
    [mockTests, classFilter, q]
  );

  const orphanPlusBrokenCount =
    summary.orphanedFilesCount + summary.brokenLinksCount;

  return (
    <div className="tch-content">
      {/* 3 Top KPI Cards */}
      <section className="tch-sec" aria-label="Storage & Content KPIs">
        <div className="tch-stats adm-stats-3">
          <div className="card tch-stat" style={{ ["--accent" as string]: "var(--yellow)" }}>
            <span className="tch-stat-ico">
              <Icon name="study" size={20} />
            </span>
            <span className="tch-stat-num">{summary.totalPdfs}</span>
            <span className="tch-stat-label">Total Active PDFs</span>
            <span className="tch-stat-sub">
              {summary.totalRevisionSheets} Revision Sheets · {summary.totalPyqs} PYQs
            </span>
          </div>

          <div className="card tch-stat" style={{ ["--accent" as string]: "var(--sage)" }}>
            <span className="tch-stat-ico">
              <Icon name="mock" size={20} />
            </span>
            <span className="tch-stat-num">{summary.publishedMockTests}</span>
            <span className="tch-stat-label">Published Mock Tests</span>
            <span className="tch-stat-sub">
              {summary.totalMockTests} total mock tests across classes
            </span>
          </div>

          <div className="card tch-stat" style={{ ["--accent" as string]: "var(--orange)" }}>
            <span className="tch-stat-ico">
              <Icon name="funnel" size={20} />
            </span>
            <span className="tch-stat-num">{orphanPlusBrokenCount}</span>
            <span className="tch-stat-label">Orphaned / Broken Files</span>
            <span className="tch-stat-sub">
              {summary.orphanedFilesCount} orphaned · {summary.brokenLinksCount} broken DB links
            </span>
          </div>
        </div>
      </section>

      {/* Main Content Audit Hub Card */}
      <section className="card tch-block" style={{ maxWidth: "1000px" }}>
        <div className="tch-block-head adm-toolbar">
          <div className="adm-block-head-text">
            <span className="tch-stat-ico" style={{ margin: 0 }}>
              <Icon name="mock" size={20} />
            </span>
            <div>
              <h2>Storage &amp; Content Audit Hub</h2>
              <p className="muted tch-lead">
                Cross-reference <code>REVISION_SHEETS</code> &amp; <code>PYQS</code> buckets against database tables, preview PDFs, edit metadata, or archive broken content.
              </p>
            </div>
          </div>

          <div className="adm-toolbar-group">
            {summary.orphanedFilesCount > 0 && (
              <button
                type="button"
                className="btn btn-primary small"
                disabled={busyId === "purge_orphans"}
                onClick={() => void handlePurgeOrphans()}
                style={{ background: "var(--orange)" }}
              >
                {busyId === "purge_orphans"
                  ? "Purging Orphans..."
                  : `Purge Orphaned Files (${summary.orphanedFilesCount})`}
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary small"
              disabled={loading}
              onClick={() => void loadStorageData(true)}
            >
              {loading ? "Auditing..." : "Run Storage Audit"}
            </button>
          </div>
        </div>

        {/* Filterable Tabs + Class 10/12 Filter + Search */}
        <div className="adm-filter-row" style={{ marginBottom: "0.85rem" }}>
          <div className="tch-chips adm-filter-group">
            {(
              [
                {
                  id: "revision",
                  label: "Revision Sheets",
                  count: filteredRevisions.length,
                },
                { id: "pyq", label: "PYQ Papers", count: filteredPyqs.length },
                { id: "mock", label: "Mock Tests", count: filteredMocks.length },
                {
                  id: "orphans",
                  label: "Orphaned Storage",
                  count: orphanedFiles.length + brokenLinks.length,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                className="tch-chip"
                aria-pressed={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{ minHeight: "38px", padding: "0 0.9rem" }}
              >
                <span>{tab.label}</span>
                <small className="tch-chip-count">{tab.count}</small>
              </button>
            ))}
          </div>

          <div className="tch-chips adm-filter-group adm-filter-group--end adm-class-chips">
            {(
              [
                { id: "all", label: "All" },
                { id: "10", label: "Class 10" },
                { id: "12", label: "Class 12" },
              ] as const
            ).map((cf) => (
              <button
                key={cf.id}
                type="button"
                className="tch-chip"
                aria-pressed={classFilter === cf.id}
                onClick={() => setClassFilter(cf.id)}
                style={{ minHeight: "36px", padding: "0 0.8rem", fontSize: "0.84rem" }}
              >
                <span>{cf.label}</span>
              </button>
            ))}
          </div>
        </div>

        <input
          type="search"
          className="tch-input"
          placeholder="Filter items by title, subject, chapter, or storage path..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ marginBottom: "1rem" }}
        />

        {error && (
          <p className="notice" role="alert" style={{ borderColor: "var(--orange)" }}>
            {error}
          </p>
        )}
        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}

        {/* TAB 1: Revision Sheets */}
        {activeTab === "revision" && (
          <ul className="tch-list">
            {filteredRevisions.length === 0 ? (
              <li className="tch-item" style={{ justifyContent: "center", padding: "2rem" }}>
                <span className="muted">No revision sheets found for the selected class filter.</span>
              </li>
            ) : (
              filteredRevisions.map((item) => {
                const isEditing = editingId === item.id;
                return (
                  <li key={item.id} className="tch-item tch-col">
                    {isEditing ? (
                      <div style={{ display: "grid", gap: "0.65rem", width: "100%" }}>
                        <div className="tch-up">
                          <div>
                            <label className="tch-label">Title</label>
                            <input
                              type="text"
                              className="tch-input"
                              value={editDraft.title}
                              onChange={(e) =>
                                setEditDraft((d) => ({ ...d, title: e.target.value }))
                              }
                            />
                          </div>
                          <div className="adm-edit-grid">
                            <div>
                              <label className="tch-label">Class</label>
                              <select
                                className="tch-input"
                                value={editDraft.classLevel}
                                onChange={(e) =>
                                  setEditDraft((d) => ({
                                    ...d,
                                    classLevel: Number(e.target.value) === 12 ? 12 : 10,
                                  }))
                                }
                              >
                                <option value={10}>Class 10</option>
                                <option value={12}>Class 12</option>
                              </select>
                            </div>
                            <div>
                              <label className="tch-label">Subject</label>
                              <input
                                type="text"
                                className="tch-input"
                                value={editDraft.subject}
                                onChange={(e) =>
                                  setEditDraft((d) => ({ ...d, subject: e.target.value }))
                                }
                              />
                            </div>
                          </div>
                        </div>
                        <div className="adm-form-actions">
                          <button
                            type="button"
                            className="btn btn-secondary small"
                            onClick={() => setEditingId(null)}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary small"
                            disabled={busyId === item.id}
                            onClick={() => void handleSaveEdit(item.id)}
                          >
                            Save Changes
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="tch-item-top">
                        <div className="adm-item-copy">
                          <strong>{item.title}</strong>
                          <span className="tch-class">Class {item.classLevel}</span>
                          <span className="tch-class">{item.subject}</span>
                          {item.hasBrokenLink && (
                            <span
                              className="tch-tag mid"
                              style={{ marginLeft: "0.4rem" }}
                            >
                              Broken Storage Link
                            </span>
                          )}
                          <small>
                            Bucket: <code>{item.storageBucket}</code> · Path:{" "}
                            <code>{item.storagePath || "local"}</code> · Chapter:{" "}
                            {item.chapterName}
                          </small>
                        </div>

                        <div className="tch-actions" style={{ flexWrap: "wrap" }}>
                          <button
                            type="button"
                            className="btn btn-secondary small"
                            onClick={() =>
                              void openPdfPreview({
                                title: item.title,
                                url: item.pdfUrl,
                                bucket: item.storageBucket,
                                storagePath: item.storagePath,
                              })
                            }
                          >
                            Preview PDF
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary small"
                            onClick={() => {
                              setEditingId(item.id);
                              setEditDraft({
                                itemType: "revision",
                                title: item.title,
                                classLevel: item.classLevel,
                                subject: item.subject,
                              });
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost small"
                            onClick={() =>
                              void handleTogglePublish(
                                item.id,
                                "revision",
                                item.isPublished,
                                item.title
                              )
                            }
                          >
                            {item.isPublished ? "Archive" : "Publish"}
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost small"
                            style={{ color: "var(--orange)" }}
                            disabled={busyId === item.id}
                            onClick={() =>
                              void handleDeleteItem({
                                id: item.id,
                                itemType: "revision",
                                title: item.title,
                              })
                            }
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })
            )}
          </ul>
        )}

        {/* TAB 2: PYQ Papers */}
        {activeTab === "pyq" && (
          <ul className="tch-list">
            {filteredPyqs.length === 0 ? (
              <li className="tch-item" style={{ justifyContent: "center", padding: "2rem" }}>
                <span className="muted">No PYQ papers found for the selected class filter.</span>
              </li>
            ) : (
              filteredPyqs.map((paper) => {
                const isEditing = editingId === paper.id;
                return (
                  <li key={paper.id} className="tch-item tch-col">
                    {isEditing ? (
                      <div style={{ display: "grid", gap: "0.65rem", width: "100%" }}>
                        <div className="tch-up">
                          <div>
                            <label className="tch-label">Paper Title</label>
                            <input
                              type="text"
                              className="tch-input"
                              value={editDraft.title}
                              onChange={(e) =>
                                setEditDraft((d) => ({ ...d, title: e.target.value }))
                              }
                            />
                          </div>
                          <div className="adm-edit-grid-3">
                            <div>
                              <label className="tch-label">Class</label>
                              <select
                                className="tch-input"
                                value={editDraft.classLevel}
                                onChange={(e) =>
                                  setEditDraft((d) => ({
                                    ...d,
                                    classLevel: Number(e.target.value) === 12 ? 12 : 10,
                                  }))
                                }
                              >
                                <option value={10}>Class 10</option>
                                <option value={12}>Class 12</option>
                              </select>
                            </div>
                            <div>
                              <label className="tch-label">Subject</label>
                              <input
                                type="text"
                                className="tch-input"
                                value={editDraft.subject}
                                onChange={(e) =>
                                  setEditDraft((d) => ({ ...d, subject: e.target.value }))
                                }
                              />
                            </div>
                            <div>
                              <label className="tch-label">Year</label>
                              <input
                                type="number"
                                className="tch-input"
                                value={editDraft.year ?? 2024}
                                onChange={(e) =>
                                  setEditDraft((d) => ({
                                    ...d,
                                    year: Number(e.target.value) || 2024,
                                  }))
                                }
                              />
                            </div>
                          </div>
                        </div>
                        <div className="adm-form-actions">
                          <button
                            type="button"
                            className="btn btn-secondary small"
                            onClick={() => setEditingId(null)}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary small"
                            disabled={busyId === paper.id}
                            onClick={() => void handleSaveEdit(paper.id)}
                          >
                            Save Changes
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="tch-item-top">
                        <div className="adm-item-copy">
                          <strong>{paper.title}</strong>
                          <span className="tch-class">Class {paper.classLevel}</span>
                          <span className="tch-class">{paper.subject}</span>
                          <span className="tch-class">{paper.year}</span>
                          {paper.hasBrokenLink && (
                            <span className="tch-tag mid" style={{ marginLeft: "0.4rem" }}>
                              Missing Storage File
                            </span>
                          )}
                          <small>
                            Bucket: <code>{paper.storageBucket}</code> · Path:{" "}
                            <code>{paper.storagePath}</code>
                          </small>
                        </div>

                        <div className="tch-actions">
                          <button
                            type="button"
                            className="btn btn-secondary small"
                            onClick={() =>
                              void openPdfPreview({
                                title: paper.title,
                                url: paper.pdfUrl,
                                bucket: paper.storageBucket,
                                storagePath: paper.storagePath,
                              })
                            }
                          >
                            Preview PDF
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary small"
                            onClick={() => {
                              setEditingId(paper.id);
                              setEditDraft({
                                itemType: "pyq",
                                title: paper.title,
                                classLevel: paper.classLevel,
                                subject: paper.subject,
                                year: paper.year,
                              });
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost small"
                            style={{ color: "var(--orange)" }}
                            disabled={busyId === paper.id}
                            onClick={() =>
                              void handleDeleteItem({
                                id: paper.id,
                                itemType: "pyq",
                                title: paper.title,
                              })
                            }
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })
            )}
          </ul>
        )}

        {/* TAB 3: Mock Tests */}
        {activeTab === "mock" && (
          <ul className="tch-list">
            {filteredMocks.length === 0 ? (
              <li className="tch-item" style={{ justifyContent: "center", padding: "2rem" }}>
                <span className="muted">No mock tests found for the selected class filter.</span>
              </li>
            ) : (
              filteredMocks.map((mock) => {
                const isEditing = editingId === mock.id;
                return (
                  <li key={mock.id} className="tch-item tch-col">
                    {isEditing ? (
                      <div style={{ display: "grid", gap: "0.65rem", width: "100%" }}>
                        <div className="tch-up">
                          <div>
                            <label className="tch-label">Mock Test Title</label>
                            <input
                              type="text"
                              className="tch-input"
                              value={editDraft.title}
                              onChange={(e) =>
                                setEditDraft((d) => ({ ...d, title: e.target.value }))
                              }
                            />
                          </div>
                          <div className="adm-edit-grid">
                            <div>
                              <label className="tch-label">Class</label>
                              <select
                                className="tch-input"
                                value={editDraft.classLevel}
                                onChange={(e) =>
                                  setEditDraft((d) => ({
                                    ...d,
                                    classLevel: Number(e.target.value) === 12 ? 12 : 10,
                                  }))
                                }
                              >
                                <option value={10}>Class 10</option>
                                <option value={12}>Class 12</option>
                              </select>
                            </div>
                            <div>
                              <label className="tch-label">Subject ID / Name</label>
                              <input
                                type="text"
                                className="tch-input"
                                value={editDraft.subject}
                                onChange={(e) =>
                                  setEditDraft((d) => ({ ...d, subject: e.target.value }))
                                }
                              />
                            </div>
                          </div>
                        </div>
                        <div className="adm-form-actions">
                          <button
                            type="button"
                            className="btn btn-secondary small"
                            onClick={() => setEditingId(null)}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary small"
                            disabled={busyId === mock.id}
                            onClick={() => void handleSaveEdit(mock.id)}
                          >
                            Save Changes
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="tch-item-top">
                        <div className="adm-item-copy">
                          <strong>{mock.title}</strong>
                          <span className="tch-class">Class {mock.classLevel}</span>
                          <span className="tch-class">{mock.subject}</span>
                          <span
                            className={`tch-tag ${mock.isPublished ? "ok" : "mid"}`}
                            style={{ marginLeft: "0.4rem" }}
                          >
                            {mock.isPublished ? "Published" : "Archived"}
                          </span>
                          <small>
                            {mock.questionCount} questions · {mock.totalMarks} marks ·{" "}
                            {mock.durationMinutes} mins
                          </small>
                        </div>

                        <div className="tch-actions">
                          <button
                            type="button"
                            className="btn btn-secondary small"
                            onClick={() => {
                              setEditingId(mock.id);
                              setEditDraft({
                                itemType: "mock",
                                title: mock.title,
                                classLevel: mock.classLevel,
                                subject: mock.subject,
                              });
                            }}
                          >
                            Edit Metadata
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary small"
                            disabled={busyId === mock.id}
                            onClick={() =>
                              void handleTogglePublish(
                                mock.id,
                                "mock",
                                mock.isPublished,
                                mock.title
                              )
                            }
                          >
                            {mock.isPublished ? "Unpublish / Archive" : "Republish"}
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost small"
                            style={{ color: "var(--orange)" }}
                            disabled={busyId === mock.id}
                            onClick={() =>
                              void handleDeleteItem({
                                id: mock.id,
                                itemType: "mock",
                                title: mock.title,
                              })
                            }
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })
            )}
          </ul>
        )}

        {/* TAB 4: Orphaned Storage & Broken DB Links */}
        {activeTab === "orphans" && (
          <div style={{ display: "grid", gap: "1rem" }}>
            {orphanedFiles.length === 0 && brokenLinks.length === 0 ? (
              <div
                className="tch-item"
                style={{ justifyContent: "center", padding: "2rem" }}
              >
                <span className="muted">
                  All storage buckets and database records are in sync! Zero orphaned files or broken DB links detected.
                </span>
              </div>
            ) : (
              <>
                {orphanedFiles.length > 0 && (
                  <div>
                    <h3 style={{ margin: "0 0 0.5rem", fontSize: "1rem" }}>
                      Orphaned Storage Files ({orphanedFiles.length})
                    </h3>
                    <ul className="tch-list">
                      {orphanedFiles.map((orp) => (
                        <li key={orp.id} className="tch-item">
                          <div className="adm-item-copy">
                            <strong>{orp.name}</strong>
                            <span className="tch-class">{orp.bucket}</span>
                            {orp.classLevel && (
                              <span className="tch-class">
                                Class {orp.classLevel}
                              </span>
                            )}
                            <small>
                              Path: <code>{orp.path}</code> · Size:{" "}
                              {Math.max(1, Math.round(orp.size / 1024))} KB
                            </small>
                          </div>
                          <div className="tch-actions">
                            <button
                              type="button"
                              className="btn btn-secondary small"
                              onClick={() =>
                                void openPdfPreview({
                                  title: orp.name,
                                  url: orp.previewUrl,
                                  bucket: orp.bucket,
                                  storagePath: orp.path,
                                })
                              }
                            >
                              Preview PDF
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost small"
                              style={{ color: "var(--orange)" }}
                              disabled={busyId === orp.id}
                              onClick={() =>
                                void handleDeleteItem({
                                  id: orp.id,
                                  itemType: "orphan",
                                  title: orp.name,
                                  bucket: orp.bucket,
                                  storagePath: orp.path,
                                })
                              }
                            >
                              Purge File
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {brokenLinks.length > 0 && (
                  <div>
                    <h3 style={{ margin: "0 0 0.5rem", fontSize: "1rem" }}>
                      Broken Database Links ({brokenLinks.length})
                    </h3>
                    <ul className="tch-list">
                      {brokenLinks.map((brk) => (
                        <li key={brk.id} className="tch-item">
                          <div className="adm-item-copy">
                            <strong>{brk.title}</strong>
                            <span className="tch-class">
                              Class {brk.classLevel} · {brk.subject}
                            </span>
                            <span className="tch-tag mid" style={{ marginLeft: "0.4rem" }}>
                              Missing in {brk.bucket}
                            </span>
                            <small>
                              Missing Path: <code>{brk.storagePath}</code>
                            </small>
                          </div>
                          <div className="tch-actions">
                            <button
                              type="button"
                              className="btn btn-ghost small"
                              style={{ color: "var(--orange)" }}
                              onClick={() =>
                                void handleDeleteItem({
                                  id: brk.id,
                                  itemType: brk.itemType,
                                  title: brk.title,
                                })
                              }
                            >
                              Remove Broken DB Row
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </section>

      {/* View-Only PDF Preview Modal (#toolbar=0) */}
      {previewPdf && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdf-preview-title"
          className="adm-modal adm-modal--pdf"
        >
          <div className="card tch-block adm-pdf-card">
            <div className="adm-pdf-head">
              <div className="adm-item-copy">
                <h3 id="pdf-preview-title" style={{ margin: 0, fontSize: "1.1rem" }}>
                  {previewPdf.title}
                </h3>
                <small className="muted">
                  View-Only Admin Audit Preview (<code>#toolbar=0</code>)
                </small>
              </div>
              <button
                type="button"
                className="btn btn-secondary small"
                onClick={() => setPreviewPdf(null)}
              >
                Close Preview
              </button>
            </div>

            <div className="adm-pdf-frame">
              {previewPdf.loading ? (
                <p className="muted" role="status">Preparing secure PDF preview…</p>
              ) : (
                <iframe
                  title={`PDF Preview: ${previewPdf.title}`}
                  src={`${previewPdf.url}#toolbar=0&navpanes=0&scrollbar=1`}
                  style={{ width: "100%", height: "100%", border: "none" }}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
