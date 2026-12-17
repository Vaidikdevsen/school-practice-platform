"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import CardDoodle from "@/components/CardDoodle";
import Icon from "@/components/Icon";
import { useAdminClass } from "@/components/admin/AdminShell";
import { useSession } from "@/components/session";
import {
  createAnnouncementAction,
  loadAllAnnouncements,
  matchesClassFilter,
  type Announcement,
  type AnnouncementPriority,
} from "@/lib/announcements";

type Audience = "all" | "10" | "12";

export default function AdminAnnouncementsPage() {
  const { classFilter } = useAdminClass();
  const session = useSession();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [audience, setAudience] = useState<Audience>(classFilter);
  const [priority, setPriority] = useState<AnnouncementPriority>("normal");
  const [isPinned, setIsPinned] = useState(false);
  const [expiresAt, setExpiresAt] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const refreshAnnouncements = useCallback(async () => {
    setError("");
    try {
      const list = await loadAllAnnouncements((synced) => setAnnouncements(synced), true);
      setAnnouncements(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load announcements.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAnnouncements();
  }, [refreshAnnouncements]);

  useEffect(() => {
    setAudience(classFilter);
  }, [classFilter]);

  const filteredAnnouncements = useMemo(
    () => announcements.filter((item) => matchesClassFilter(item.targetClasses, classFilter)),
    [announcements, classFilter]
  );

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");

    try {
      const result = await createAnnouncementAction({
        title,
        content,
        targetClasses: audience === "all" ? ["10", "12"] : [audience],
        priority,
        isActive: true,
        isPinned,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        authorName: session.displayName || "Admin",
      });

      if (!result.ok) {
        setError(result.error || "Could not publish the announcement.");
        return;
      }

      if (result.announcements) setAnnouncements(result.announcements);
      else await refreshAnnouncements();
      setTitle("");
      setContent("");
      setPriority("normal");
      setIsPinned(false);
      setExpiresAt("");
      setNotice("Announcement published.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not publish the announcement.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="tch-sub-stack">
      <section className="card tinted a-sand has-doodle tch-block">
        <CardDoodle name="wave" />
        <div className="tch-block-head">
          <span className="offer-ico">
            <Icon name="megaphone" size={24} />
          </span>
          <div>
            <h2>Post Announcement</h2>
            <p className="muted tch-lead">Publish an update for Class 10, Class 12, or both.</p>
          </div>
        </div>

        <form className="tch-sub-stack" onSubmit={handleSubmit}>
          <div>
            <label className="tch-label" htmlFor="admin-announcement-title">Title</label>
            <input
              id="admin-announcement-title"
              className="tch-input"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={255}
              required
            />
          </div>

          <div>
            <label className="tch-label" htmlFor="admin-announcement-content">Message</label>
            <textarea
              id="admin-announcement-content"
              className="tch-input"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              rows={5}
              required
            />
          </div>

          <div className="row-between" style={{ gap: "1rem", flexWrap: "wrap" }}>
            <div style={{ flex: "1 1 180px" }}>
              <label className="tch-label" htmlFor="admin-announcement-audience">Audience</label>
              <select
                id="admin-announcement-audience"
                className="tch-input"
                value={audience}
                onChange={(event) => setAudience(event.target.value as Audience)}
              >
                <option value="all">All classes</option>
                <option value="10">Class 10</option>
                <option value="12">Class 12</option>
              </select>
            </div>
            <div style={{ flex: "1 1 180px" }}>
              <label className="tch-label" htmlFor="admin-announcement-priority">Priority</label>
              <select
                id="admin-announcement-priority"
                className="tch-input"
                value={priority}
                onChange={(event) => setPriority(event.target.value as AnnouncementPriority)}
              >
                <option value="low">Notice</option>
                <option value="normal">Update</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div style={{ flex: "1 1 180px" }}>
              <label className="tch-label" htmlFor="admin-announcement-expiry">Expiry (optional)</label>
              <input
                id="admin-announcement-expiry"
                type="datetime-local"
                className="tch-input"
                value={expiresAt}
                onChange={(event) => setExpiresAt(event.target.value)}
              />
            </div>
          </div>

          <label style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
            <input type="checkbox" checked={isPinned} onChange={(event) => setIsPinned(event.target.checked)} />
            Pin this announcement on the student dashboard
          </label>

          {error && <p className="error" role="alert">{error}</p>}
          {notice && <p className="success" role="status">{notice}</p>}

          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              <Icon name="send" size={17} />
              {busy ? "Publishing..." : "Publish Announcement"}
            </button>
          </div>
        </form>
      </section>

      <section className="card tinted a-blue has-doodle tch-block">
        <CardDoodle name="clip" />
        <div className="tch-block-head">
          <div>
            <h2>Announcements</h2>
            <p className="muted tch-lead">
              {filteredAnnouncements.length} shown for {classFilter === "all" ? "all classes" : `Class ${classFilter}`}.
            </p>
          </div>
        </div>

        {loading ? (
          <p className="muted" role="status">Loading announcements...</p>
        ) : filteredAnnouncements.length === 0 ? (
          <p className="muted">No announcements found for this class filter.</p>
        ) : (
          <div className="tch-sub-stack">
            {filteredAnnouncements.map((item) => {
              const authorRole =
                item.authorRole ??
                (item.authorName === session.displayName ? session.role : null);
              return (
                <article key={item.id} className="card" style={{ padding: "1rem" }}>
                  <div className="row-between" style={{ gap: "0.75rem", flexWrap: "wrap" }}>
                    <h3 style={{ margin: 0 }}>{item.title}</h3>
                    <span className="badge">{item.isPinned ? "Pinned" : item.priority}</span>
                  </div>
                  <p style={{ whiteSpace: "pre-wrap" }}>{item.content}</p>
                  <small className="muted">
                    {item.targetClasses.join(", ")} · By: {item.authorName} ({authorRole ?? "Unknown role"}) · {new Date(item.createdAt).toLocaleDateString()}
                    {item.expiresAt ? ` · Expires ${new Date(item.expiresAt).toLocaleDateString()}` : ""}
                    {!item.isActive ? " · Inactive" : ""}
                  </small>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
