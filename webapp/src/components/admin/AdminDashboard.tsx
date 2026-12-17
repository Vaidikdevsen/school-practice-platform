"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { getAccessToken } from "@/lib/apiAuth";
import Icon from "@/components/Icon";

type DashboardMetrics = {
  totalUsers: number;
  aiQueriesToday: number;
  dateUtc: string;
};

export default function AdminDashboard() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadMetrics = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const token = await getAccessToken();
      const response = await fetch("/api/admin/dashboard", {
        cache: "no-store",
        credentials: "same-origin",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      let result: unknown;
      try {
        result = await response.json();
      } catch {
        throw new Error("The server returned an invalid dashboard response.");
      }

      if (!response.ok) {
        const message =
          result && typeof result === "object" && "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "Could not load dashboard metrics.";
        throw new Error(message);
      }
      if (
        !result ||
        typeof result !== "object" ||
        !("totalUsers" in result) ||
        typeof result.totalUsers !== "number" ||
        !Number.isSafeInteger(result.totalUsers) ||
        !("aiQueriesToday" in result) ||
        typeof result.aiQueriesToday !== "number" ||
        !Number.isSafeInteger(result.aiQueriesToday) ||
        !("dateUtc" in result) ||
        typeof result.dateUtc !== "string"
      ) {
        throw new Error("The server returned incomplete dashboard metrics.");
      }
      setMetrics({
        totalUsers: result.totalUsers,
        aiQueriesToday: result.aiQueriesToday,
        dateUtc: result.dateUtc,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load dashboard metrics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMetrics();
  }, [loadMetrics]);

  return (
    <>
      <section className="tch-sec" aria-labelledby="admin-dashboard-title">
        <div className="row-between" style={{ gap: "1rem", flexWrap: "wrap" }}>
          <div>
            <h2 id="admin-dashboard-title">Platform Overview</h2>
            <p className="muted">Live account and AI tutor activity from the database.</p>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => void loadMetrics()}
            disabled={loading}
          >
            Refresh
          </button>
        </div>

        {error && <p className="notice" role="alert">{error}</p>}

        <div className="tch-stats">
          <article className="card tch-stat" style={{ ["--accent" as string]: "var(--yellow)" }}>
            <span className="tch-stat-ico"><Icon name="users" size={20} /></span>
            <span className="tch-stat-num">
              {loading && !metrics ? "…" : metrics?.totalUsers.toLocaleString() ?? "—"}
            </span>
            <span className="tch-stat-label">Users</span>
            <span className="tch-stat-sub">Accounts in the profiles database</span>
          </article>

          <article className="card tch-stat" style={{ ["--accent" as string]: "var(--orange)" }}>
            <span className="tch-stat-ico"><Icon name="sparkle" size={20} /></span>
            <span className="tch-stat-num">
              {loading && !metrics ? "…" : metrics?.aiQueriesToday.toLocaleString() ?? "—"}
            </span>
            <span className="tch-stat-label">AI Queries Today</span>
            <span className="tch-stat-sub">
              {metrics ? `Student tutor messages · ${metrics.dateUtc} UTC` : "Student tutor messages"}
            </span>
          </article>

          <Link
            href="/admin/users"
            className="card tch-stat"
            style={{
              ["--accent" as string]: "var(--sage)",
              textDecoration: "none",
            }}
          >
            <span className="tch-stat-ico">
              <Icon name="users" size={20} />
            </span>
            <span className="tch-stat-num adm-stat-word">Users</span>
            <span className="tch-stat-label">User &amp; Role Manager</span>
            <span className="tch-stat-sub">Promote teachers &amp; assign classes →</span>
          </Link>

          <Link
            href="/admin/storage"
            className="card tch-stat"
            style={{
              ["--accent" as string]: "var(--yellow)",
              textDecoration: "none",
            }}
          >
            <span className="tch-stat-ico">
              <Icon name="mock" size={20} />
            </span>
            <span className="tch-stat-num adm-stat-word">Audit</span>
            <span className="tch-stat-label">Storage &amp; Syllabus</span>
            <span className="tch-stat-sub">Audit PDFs, mocks &amp; chapters →</span>
          </Link>
        </div>
      </section>

      <section className="tch-sec" aria-labelledby="admin-dashboard-shortcuts">
        <h2 id="admin-dashboard-shortcuts">Quick links</h2>
        <div className="tch-chips">
          <Link className="tch-chip" href="/admin/users">
            <Icon name="users" size={17} /> Users &amp; Roles
          </Link>
          <Link className="tch-chip" href="/admin/announcements">
            <Icon name="megaphone" size={17} /> Announcements
          </Link>
          <Link className="tch-chip" href="/admin/doubts">
            <Icon name="doubt" size={17} /> Doubts &amp; AI Audit
          </Link>
        </div>
      </section>
    </>
  );
}
