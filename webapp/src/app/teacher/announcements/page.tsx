"use client";

import { useCallback, useEffect, useState } from "react";
import Icon from "@/components/Icon";
import CardDoodle from "@/components/CardDoodle";
import { scopeText, useClassChoice } from "@/components/teacher/teacher";
import { useSession } from "@/components/session";
import {
  ANNOUNCEMENTS_SYNC_EVENT,
  createAnnouncementAction,
  deleteAnnouncementAction,
  loadAllAnnouncements,
  loadLocalAnnouncements,
  matchesClassFilter,
  updateAnnouncementAction,
  type Announcement,
  type AnnouncementPriority,
} from "@/lib/announcements";
import { supabase, supabaseConfigured } from "@/lib/supabase";

export default function AnnouncementsPage() {
  const { sel } = useClassChoice();
  const session = useSession();

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Form states
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [priority, setPriority] = useState<AnnouncementPriority>("normal");
  const [targetClassChoice, setTargetClassChoice] = useState<"all" | "10" | "12">("all");
  const [isPinned, setIsPinned] = useState(false);
  const [expiresAt, setExpiresAt] = useState<string>("");

  const refreshAnnouncements = useCallback(async (forceNetwork = true) => {
    try {
      const list = await loadAllAnnouncements((synced) => {
        setAnnouncements(synced);
        setLoading(false);
      }, forceNetwork);
      setAnnouncements(list);
    } catch {
      // keep existing
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const local = loadLocalAnnouncements();
    if (local && local.length > 0) setAnnouncements(local);
    loadAllAnnouncements((synced) => {
      if (!cancelled) {
        setAnnouncements(synced);
        setLoading(false);
      }
    }, true).then((list) => {
      if (!cancelled) {
        setAnnouncements(list);
        setLoading(false);
      }
    });

    const onLocalSync = (e: Event) => {
      const detail = (e as CustomEvent<Announcement[]>).detail;
      if (!cancelled && Array.isArray(detail)) {
        setAnnouncements(detail);
      }
    };
    window.addEventListener(ANNOUNCEMENTS_SYNC_EVENT, onLocalSync);

    const interval = setInterval(() => {
      if (!cancelled) void refreshAnnouncements(true);
    }, 60_000);

    let channel: any = null;
    if (supabaseConfigured) {
      try {
        channel = supabase()
          .channel("teacher-announcements-sync")
          .on("postgres_changes", { event: "*", schema: "public", table: "announcements" }, () => {
            void refreshAnnouncements(true);
          })
          .subscribe();
      } catch {
        // ignore
      }
    }

    return () => {
      cancelled = true;
      window.removeEventListener(ANNOUNCEMENTS_SYNC_EVENT, onLocalSync);
      clearInterval(interval);
      if (channel) {
        try {
          supabase().removeChannel(channel);
        } catch {
          // ignore
        }
      }
    };
  }, [refreshAnnouncements]);

  // Set default class choice based on active header selector
  useEffect(() => {
    if (sel.startsWith("10")) setTargetClassChoice("10");
    else if (sel.startsWith("12")) setTargetClassChoice("12");
    else setTargetClassChoice("all");
  }, [sel]);

  const handleExpiryPreset = (days: number | null) => {
    if (days === null) {
      setExpiresAt("");
      return;
    }
    const d = new Date(Date.now() + days * 86400000);
    // Format to YYYY-MM-DDTHH:MM for input[type="datetime-local"]
    const pad = (n: number) => String(n).padStart(2, "0");
    const formatted = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    setExpiresAt(formatted);
  };

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setStatusMessage("");

    if (!title.trim()) {
      setErrorMessage("Please enter an announcement title.");
      return;
    }
    if (!content.trim()) {
      setErrorMessage("Please enter announcement message content.");
      return;
    }

    setBusy(true);
    try {
      const targetClasses = targetClassChoice === "all" ? ["10", "12"] : [targetClassChoice];
      const authorName = session.displayName || "Teacher";

      const res = await createAnnouncementAction({
        title: title.trim(),
        content: content.trim(),
        priority,
        targetClasses,
        isPinned: Boolean(isPinned),
        isActive: true,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        authorName,
      });

      if (!res.ok) {
        setErrorMessage(res.error || "Failed to post announcement.");
        return;
      }

      if (res.announcements) {
        setAnnouncements(res.announcements);
      } else {
        await refreshAnnouncements(true);
      }

      // Reset form
      setTitle("");
      setContent("");
      setPriority("normal");
      setIsPinned(false);
      setExpiresAt("");
      setStatusMessage("Announcement published successfully to database!");
      setTimeout(() => setStatusMessage(""), 5000);
    } finally {
      setBusy(false);
    }
  };

  const handleTogglePin = async (id: string, current: boolean) => {
    const nextPinned = !Boolean(current);
    setAnnouncements((prev) =>
      [...prev]
        .map((a) => (a.id === id ? { ...a, isPinned: nextPinned, updatedAt: new Date().toISOString() } : a))
        .sort((a, b) => {
          if (Boolean(a.isPinned) !== Boolean(b.isPinned)) return a.isPinned ? -1 : 1;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        })
    );
    try {
      const res = await updateAnnouncementAction(id, { isPinned: nextPinned });
      if (res.announcements) setAnnouncements(res.announcements);
      else await refreshAnnouncements(true);
    } catch {
      // ignore
    }
  };

  const handleToggleActive = async (id: string, current: boolean) => {
    const nextActive = !Boolean(current);
    setAnnouncements((prev) =>
      prev.map((a) => (a.id === id ? { ...a, isActive: nextActive, updatedAt: new Date().toISOString() } : a))
    );
    try {
      const res = await updateAnnouncementAction(id, { isActive: nextActive });
      if (res.announcements) setAnnouncements(res.announcements);
      else await refreshAnnouncements(true);
    } catch {
      // ignore
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to permanently delete this announcement?")) return;
    try {
      const res = await deleteAnnouncementAction(id);
      if (res.announcements) setAnnouncements(res.announcements);
      else await refreshAnnouncements(true);
      setStatusMessage("Announcement removed.");
      setTimeout(() => setStatusMessage(""), 4000);
    } catch {
      // ignore
    }
  };

  // Filter existing announcements by active class selector
  const filteredList = announcements.filter((a) => matchesClassFilter(a.targetClasses, sel));

  return (
    <div className="tch-sub-stack">
      {/* 1. Create Announcement Block */}
      <section className="card tinted a-sand has-doodle tch-block">
        <CardDoodle name="wave" />
        <div className="tch-block-head">
          <span className="offer-ico">
            <Icon name="megaphone" size={24} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
              <h2>Post Class Announcement</h2>
              <span className="badge badge-answered" style={{ fontSize: "0.82rem" }}>
                ● Database Connected
              </span>
            </div>
            <p className="muted tch-lead">
              Share exam dates, study reminders, and urgent alerts with {scopeText(sel)}.
            </p>
          </div>
        </div>

        {statusMessage && (
          <div className="notice" role="status" style={{ background: "var(--surface-sunken)", color: "var(--emerald)", fontWeight: 600, marginBottom: "0.9rem" }}>
            {statusMessage}
          </div>
        )}

        {errorMessage && (
          <div className="notice" role="alert" style={{ background: "var(--surface-sunken)", color: "var(--crimson, #e05252)", fontWeight: 600, marginBottom: "0.9rem" }}>
            {errorMessage}
          </div>
        )}

        <form onSubmit={handlePost} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {/* Announcement Title / Name */}
          <div>
            <label className="tch-label" htmlFor="announcement-title">
              Announcement Title / Name *
            </label>
            <input
              id="announcement-title"
              type="text"
              className="tch-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Mathematics Unit Test on Friday · Chapters 3 & 4"
              maxLength={255}
              required
            />
          </div>

          {/* Message Content */}
          <div>
            <label className="tch-label" htmlFor="announcement-content">
              Announcement Message *
            </label>
            <textarea
              id="announcement-content"
              className="tch-input"
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write the detailed announcement for students. Include any necessary preparation steps, deadlines, or test syllabus."
              required
            />
          </div>

          {/* Priority & Target Classes Row (2 cols on tablet/PC, 1 col on mobile) */}
          <div className="tch-up">
            {/* Priority Selector */}
            <div>
              <label className="tch-label">
                Priority Level
              </label>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                {(
                  [
                    { id: "normal", label: "Normal", badge: "Update", color: "var(--emerald)" },
                    { id: "urgent", label: "🔥 Urgent", badge: "Urgent Alert", color: "var(--crimson, #e05252)" },
                    { id: "low", label: "Low", badge: "Notice", color: "var(--sand-tone, #c4a482)" },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPriority(p.id)}
                    style={{
                      flex: "1 1 75px",
                      minWidth: "70px",
                      minHeight: "40px",
                      padding: "0.45rem 0.6rem",
                      borderRadius: "8px",
                      fontSize: "0.85rem",
                      fontWeight: 700,
                      cursor: "pointer",
                      border: priority === p.id ? `2px solid ${p.color}` : "1px solid var(--line)",
                      background: priority === p.id ? `color-mix(in srgb, ${p.color} 18%, transparent)` : "var(--surface)",
                      color: priority === p.id ? p.color : "var(--ink-muted)",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Target Classes */}
            <div>
              <label className="tch-label">
                Target Audience
              </label>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                {(
                  [
                    { id: "all", label: "All Classes" },
                    { id: "10", label: "Class 10" },
                    { id: "12", label: "Class 12" },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setTargetClassChoice(c.id)}
                    style={{
                      flex: "1 1 75px",
                      minWidth: "70px",
                      minHeight: "40px",
                      padding: "0.45rem 0.6rem",
                      borderRadius: "8px",
                      fontSize: "0.85rem",
                      fontWeight: 700,
                      cursor: "pointer",
                      border: targetClassChoice === c.id ? "2px solid var(--yellow)" : "1px solid var(--line)",
                      background: targetClassChoice === c.id ? "color-mix(in srgb, var(--yellow) 18%, transparent)" : "var(--surface)",
                      color: targetClassChoice === c.id ? "var(--yellow)" : "var(--ink-muted)",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Expiration Date Selection */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.45rem", flexWrap: "wrap", gap: "0.4rem" }}>
              <label className="tch-label" htmlFor="announcement-expiry" style={{ margin: 0 }}>
                Expiration Date (When it Expires)
              </label>
              <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                <span style={{ fontSize: "0.78rem", color: "var(--ink-muted)", alignSelf: "center", marginRight: "0.2rem" }}>Quick:</span>
                <button type="button" className="btn btn-ghost" style={{ fontSize: "0.75rem", padding: "2px 7px", minHeight: "28px" }} onClick={() => handleExpiryPreset(1)}>
                  1 Day
                </button>
                <button type="button" className="btn btn-ghost" style={{ fontSize: "0.75rem", padding: "2px 7px", minHeight: "28px" }} onClick={() => handleExpiryPreset(3)}>
                  3 Days
                </button>
                <button type="button" className="btn btn-ghost" style={{ fontSize: "0.75rem", padding: "2px 7px", minHeight: "28px" }} onClick={() => handleExpiryPreset(7)}>
                  1 Week
                </button>
                <button type="button" className="btn btn-ghost" style={{ fontSize: "0.75rem", padding: "2px 7px", minHeight: "28px" }} onClick={() => handleExpiryPreset(null)}>
                  No Expiry
                </button>
              </div>
            </div>
            <input
              id="announcement-expiry"
              type="datetime-local"
              className="tch-input"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
            />
            <small style={{ color: "var(--ink-muted)", marginTop: "0.3rem", display: "block" }}>
              {expiresAt ? `Automatically hides from students on ${new Date(expiresAt).toLocaleString()}` : "Leaves the announcement visible until manually deactivated or deleted."}
            </small>
          </div>

          {/* Pin Toggle */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", padding: "0.4rem 0" }}>
            <input
              id="pin-toggle"
              type="checkbox"
              checked={isPinned}
              onChange={(e) => setIsPinned(e.target.checked)}
              style={{ width: "20px", height: "20px", cursor: "pointer", accentColor: "var(--yellow)", flex: "none" }}
            />
            <label htmlFor="pin-toggle" style={{ cursor: "pointer", fontSize: "0.92rem", fontWeight: 600 }}>
              📌 Pin to top of student dashboard
            </label>
          </div>

          {/* Submit Button */}
          <div className="row-between" style={{ justifyContent: "flex-end" }}>
            <button
              type="submit"
              disabled={busy}
              className="btn btn-primary tch-send"
            >
              <Icon name="send" size={17} />
              {busy ? "Publishing to Database..." : "Publish Announcement"}
            </button>
          </div>
        </form>
      </section>

      {/* 2. Existing Announcements List */}
      <section className="card tinted a-blue has-doodle tch-block">
        <CardDoodle name="clip" />
        <div className="tch-block-head">
          <span className="offer-ico">
            <Icon name="study" size={24} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
              <h2>Active & Published Announcements</h2>
              <span className="muted" style={{ fontSize: "0.85rem", fontWeight: 600 }}>
                {filteredList.length} total for {scopeText(sel)}
              </span>
            </div>
            <p className="muted tch-lead">
              Manage active visibility, pin priority, or remove published notices.
            </p>
          </div>
        </div>

        {loading ? (
          <p className="muted" style={{ padding: "1.5rem 0", textAlign: "center" }}>
            Loading announcements from database...
          </p>
        ) : filteredList.length === 0 ? (
          <div style={{ padding: "2rem 1rem", textAlign: "center", color: "var(--ink-muted)" }}>
            <p style={{ margin: 0, fontSize: "1rem" }}>No announcements found for this class filter.</p>
            <p style={{ margin: "0.3rem 0 0", fontSize: "0.85rem" }}>Create your first announcement using the form above.</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.9rem", marginTop: "0.8rem" }}>
            {filteredList.map((item) => {
              const isUrgent = item.priority === "urgent";
              const isLow = item.priority === "low";
              const isExpired = item.expiresAt ? new Date(item.expiresAt).getTime() < Date.now() : false;
              const pinned = Boolean(item.isPinned);
              const authorRole =
                item.authorRole ??
                (item.authorName === session.displayName ? session.role : null);

              return (
                <div
                  key={item.id}
                  style={{
                    padding: "1rem 1.15rem",
                    borderRadius: "12px",
                    background: "var(--surface)",
                    border: `1px solid ${pinned ? "var(--yellow)" : "var(--line)"}`,
                    opacity: item.isActive && !isExpired ? 1 : 0.65,
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.6rem",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.6rem", flexWrap: "wrap" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
                      {pinned && (
                        <span
                          style={{
                            fontSize: "0.7rem",
                            fontWeight: 800,
                            padding: "2px 7px",
                            borderRadius: "5px",
                            background: "color-mix(in srgb, var(--yellow) 20%, transparent)",
                            color: "var(--yellow)",
                          }}
                        >
                          📌 Pinned
                        </span>
                      )}
                      <span
                        style={{
                          fontSize: "0.7rem",
                          fontWeight: 800,
                          textTransform: "uppercase",
                          padding: "2px 7px",
                          borderRadius: "5px",
                          letterSpacing: "0.4px",
                          background: isUrgent
                            ? "color-mix(in srgb, var(--crimson, #e05252) 18%, transparent)"
                            : isLow
                            ? "color-mix(in srgb, var(--sand-tone, #c4a482) 18%, transparent)"
                            : "color-mix(in srgb, var(--emerald) 18%, transparent)",
                          color: isUrgent ? "var(--crimson, #e05252)" : isLow ? "var(--sand-tone, #c4a482)" : "var(--emerald)",
                        }}
                      >
                        {isUrgent ? "🔥 Urgent" : isLow ? "Notice" : "Update"}
                      </span>
                      <span
                        style={{
                          fontSize: "0.72rem",
                          padding: "2px 7px",
                          borderRadius: "5px",
                          background: "var(--surface-sunken)",
                          color: "var(--ink-muted)",
                          fontWeight: 600,
                        }}
                      >
                        {item.targetClasses.includes("all") || (item.targetClasses.includes("10") && item.targetClasses.includes("12"))
                          ? "All Classes"
                          : `Class ${item.targetClasses.join(", ")}`}
                      </span>
                      {!item.isActive && (
                        <span style={{ fontSize: "0.72rem", color: "var(--crimson, #e05252)", fontWeight: 700 }}>
                          (Inactive)
                        </span>
                      )}
                      {isExpired && (
                        <span style={{ fontSize: "0.72rem", color: "var(--crimson, #e05252)", fontWeight: 700 }}>
                          (Expired)
                        </span>
                      )}
                    </div>
                    <time style={{ fontSize: "0.78rem", color: "var(--ink-muted)", whiteSpace: "nowrap" }}>
                      {new Date(item.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                    </time>
                  </div>

                  <div>
                    <h3 style={{ margin: "0 0 0.35rem", fontSize: "1.05rem", fontWeight: 700 }}>
                      {item.title}
                    </h3>
                    <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--ink-muted)", whiteSpace: "pre-wrap", lineHeight: 1.5 }}>
                      {item.content}
                    </p>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", borderTop: "1px solid var(--line)", paddingTop: "0.5rem" }}>
                    <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                      <span>By: <strong>{item.authorName}</strong> ({authorRole ?? "Unknown role"})</span>
                      {item.expiresAt && (
                        <span style={{ marginLeft: "0.8rem", display: "inline-block" }}>
                          Expires: {new Date(item.expiresAt).toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                        </span>
                      )}
                    </div>

                    <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ fontSize: "0.78rem", padding: "0.3rem 0.65rem", minHeight: "36px" }}
                        onClick={() => handleTogglePin(item.id, pinned)}
                      >
                        {pinned ? "Unpin" : "Pin"}
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ fontSize: "0.78rem", padding: "0.3rem 0.65rem", minHeight: "36px" }}
                        onClick={() => handleToggleActive(item.id, item.isActive)}
                      >
                        {item.isActive ? "Hide" : "Show"}
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ fontSize: "0.78rem", padding: "0.3rem 0.65rem", minHeight: "36px", color: "var(--crimson, #e05252)" }}
                        onClick={() => handleDelete(item.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
