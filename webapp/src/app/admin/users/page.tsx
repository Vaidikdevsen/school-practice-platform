"use client";

import { ALL_SUBJECT_NAMES } from "@/lib/subjects";
import TeacherClasses from "@/components/admin/TeacherClasses";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getAccessToken } from "@/lib/apiAuth";
import { getCached, invalidateClientCache, swrFetch } from "@/lib/clientCache";
import { useAdminClass } from "@/components/admin/AdminShell";
import Icon from "@/components/Icon";
import SuspendDialog from "@/components/SuspendDialog";

type UserRole = "student" | "teacher" | "admin";

type AdminUser = {
  id: string;
  full_name: string;
  email: string;
  reg_no: string | null;
  role: UserRole;
  class_level: 10 | 12 | null;
  section: string | null;
  subject: string | null;
  is_suspended: boolean;
  suspension_reason?: string | null;
  suspended_by?: string | null;
  last_sign_in_at: string | null;
  created_at: string;
};

type UserSummary = {
  total: number;
  students: number;
  teachers: number;
  admins: number;
  class10: number;
  class12: number;
  suspended: number;
};

type ConfirmDialogState = {
  action: "reset_progress" | "delete_user";
  user: AdminUser;
} | null;

const ROLE_FILTERS = [
  { id: "all", label: "All Roles" },
  { id: "student", label: "Students" },
  { id: "teacher", label: "Teachers" },
  { id: "admin", label: "Admins" },
] as const;

const STATUS_FILTERS = [
  { id: "all", label: "All Statuses" },
  { id: "active", label: "Active" },
  { id: "suspended", label: "Suspended" },
] as const;

const SECTIONS = ["A", "B", "C", "D"];
const TEACHER_SUBJECTS = ALL_SUBJECT_NAMES;

export default function AdminUsersPage() {
  const { classFilter, setClassFilter } = useAdminClass();
  const defaultCacheKey = `admin:users::all:${classFilter}`;
  const [users, setUsers] = useState<AdminUser[]>(
    () => getCached<{ users: AdminUser[]; summary: UserSummary }>(defaultCacheKey)?.users ?? []
  );
  const [summary, setSummary] = useState<UserSummary>(
    () =>
      getCached<{ users: AdminUser[]; summary: UserSummary }>(defaultCacheKey)?.summary ?? {
        total: 0,
        students: 0,
        teachers: 0,
        admins: 0,
        class10: 0,
        class12: 0,
        suspended: 0,
      }
  );
  const [loading, setLoading] = useState<boolean>(
    () => !getCached<{ users: AdminUser[]; summary: UserSummary }>(defaultCacheKey)
  );
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [busyId, setBusyId] = useState<string>("");
  // The account being suspended or restored: the admin must write the reason before it is suspended.
  const [suspendTarget, setSuspendTarget] = useState<AdminUser | null>(null);
  const [suspendError, setSuspendError] = useState("");
  const [notice, setNotice] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [confirmModal, setConfirmModal] = useState<ConfirmDialogState>(null);
  const [editingUserId, setEditingUserId] = useState("");
  const [editDraft, setEditDraft] = useState({ full_name: "", email: "", reg_no: "" });

  // Add User & Bulk Import Modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [addTab, setAddTab] = useState<"single" | "bulk">("single");
  const [submittingAdd, setSubmittingAdd] = useState(false);
  const [addError, setAddError] = useState("");

  // Single User Form state
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("student");
  const [newClassLevel, setNewClassLevel] = useState<10 | 12>(10);
  const [newSection, setNewSection] = useState("A");
  const [newSubject, setNewSubject] = useState("Mathematics");
  const [newRegNo, setNewRegNo] = useState("");

  // Bulk Import state
  const [bulkText, setBulkText] = useState("");

  const fetchUsers = useCallback(async (forceNetwork = false) => {
    const cacheKey = `admin:users:${search.trim()}:${roleFilter}:${statusFilter}:${classFilter}`;
    const cached = getCached<{ users?: AdminUser[]; summary?: UserSummary }>(cacheKey);
    if (cached && !forceNetwork) {
      if (cached.users) setUsers(cached.users);
      if (cached.summary) setSummary(cached.summary);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError("");

    const applyResult = (json: { users?: AdminUser[]; summary?: UserSummary }) => {
      setUsers(json.users ?? []);
      if (json.summary) setSummary(json.summary);
      setLoading(false);
    };

    try {
      if (forceNetwork) invalidateClientCache("admin:users:");
      const data = await swrFetch<{ users?: AdminUser[]; summary?: UserSummary }>(
        cacheKey,
        async () => {
          const token = await getAccessToken();
          const params = new URLSearchParams();
          if (search.trim()) params.set("search", search.trim());
          if (roleFilter !== "all") params.set("role", roleFilter);
          if (statusFilter !== "all") params.set("status", statusFilter);
          if (classFilter !== "all") params.set("class_level", classFilter);

          const res = await fetch(`/api/admin/users?${params.toString()}`, {
            credentials: "same-origin",
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });
          const json = (await res.json().catch(() => ({}))) as {
            users?: AdminUser[];
            summary?: UserSummary;
            error?: string;
          };
          if (!res.ok) {
            throw new Error(json.error ?? "Could not load users.");
          }
          return json;
        },
        {
          ttlMs: 180 * 1000,
          staleTtlMs: 30 * 60 * 1000,
          forceNetwork,
          onUpdate: applyResult,
        }
      );
      applyResult(data);
    } catch (e) {
      if (!cached) {
        setError(e instanceof Error ? e.message : "Could not load users.");
      }
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statusFilter, classFilter]);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  function beginEditingUser(user: AdminUser) {
    setEditingUserId(user.id);
    setEditDraft({
      full_name: user.full_name,
      email: user.email,
      reg_no: user.reg_no ?? "",
    });
  }

  // Optimistic PATCH update for profile details, role fields, or suspension
  async function handlePatchUser(
    user: AdminUser,
    patch: Partial<{
      role: UserRole;
      class_level: 10 | 12 | null;
      section: string | null;
      subject: string | null;
      is_suspended: boolean;
      suspension_reason: string | null;
      full_name: string;
      email: string;
      reg_no: string | null;
    }>,
    toastMessage: string
  ) {
    setError("");
    setNotice("");
    const previousUsers = [...users];
    const previousSummary = summary;

    // Optimistic UI update
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== user.id) return u;
        const nextRole = patch.role ?? u.role;
        const isAdmin = nextRole === "admin";
        return {
          ...u,
          ...patch,
          class_level: isAdmin ? null : patch.class_level ?? u.class_level,
          section:
            nextRole === "teacher" || isAdmin
              ? null
              : patch.section ?? u.section ?? "A",
          subject:
            nextRole === "teacher"
              ? patch.subject ?? u.subject ?? "Mathematics"
              : null,
        };
      })
    );
    if (patch.is_suspended !== undefined && patch.is_suspended !== user.is_suspended) {
      setSummary((prev) => ({
        ...prev,
        suspended: Math.max(
          0,
          prev.suspended + (patch.is_suspended ? 1 : -1)
        ),
      }));
    }

    setBusyId(user.id);
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          id: user.id,
          ...patch,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        user?: AdminUser;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error ?? "Failed to update user.");
      }
      if (json.user) {
        setUsers((prev) =>
          prev.map((u) => (u.id === user.id ? { ...u, ...json.user } : u))
        );
      }
      invalidateClientCache("admin:users:");
      setNotice(toastMessage);
      return true;
    } catch (e) {
      setUsers(previousUsers);
      setSummary(previousSummary);
      setError(e instanceof Error ? e.message : "Failed to update user.");
      return false;
    } finally {
      setBusyId("");
    }
  }

  async function submitSuspension(user: AdminUser, reason: string | null) {
    setSuspendError("");
    const patch = reason
      ? { is_suspended: true, suspension_reason: reason }
      : { is_suspended: false, suspension_reason: null };
    const done = await handlePatchUser(
      user,
      patch,
      reason ? `Suspended account for ${user.full_name}.` : `Reactivated account for ${user.full_name}.`
    );
    if (done) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id
            ? { ...u, suspension_reason: reason, suspended_by: reason ? "School admin" : null }
            : u
        )
      );
      setSuspendTarget(null);
    } else {
      setSuspendError("It could not be saved. Check the message at the top of the page and try again.");
    }
  }

  async function executeConfirmAction() {
    if (!confirmModal) return;
    const { action, user } = confirmModal;
    setBusyId(user.id);
    setError("");
    setNotice("");

    try {
      const token = await getAccessToken();
      const res = await fetch(
        `/api/admin/users?action=${encodeURIComponent(action)}&userId=${encodeURIComponent(user.id)}`,
        {
          method: "DELETE",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ action, userId: user.id, id: user.id }),
        }
      );
      const json = (await res.json().catch(() => ({}))) as {
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error ?? "Operation failed.");
      }

      if (action === "delete_user") {
        setUsers((prev) => prev.filter((u) => u.id !== user.id));
        setNotice(
          json.message ?? `Deleted account for ${user.full_name} (${user.email}).`
        );
        setSummary((prev) => ({
          ...prev,
          total: Math.max(0, prev.total - 1),
          students: user.role === "student" ? Math.max(0, prev.students - 1) : prev.students,
          teachers: user.role === "teacher" ? Math.max(0, prev.teachers - 1) : prev.teachers,
          admins: user.role === "admin" ? Math.max(0, prev.admins - 1) : prev.admins,
          class10: user.class_level === 10 ? Math.max(0, prev.class10 - 1) : prev.class10,
          class12: user.class_level === 12 ? Math.max(0, prev.class12 - 1) : prev.class12,
        }));
      } else {
        setNotice(
          json.message ??
            `Cleared mock test attempts and progress for ${user.full_name}.`
        );
      }
      setConfirmModal(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Operation failed.");
    } finally {
      setBusyId("");
    }
  }

  // Parse bulk CSV input
  const parsedBulkUsers = useMemo(() => {
    if (!bulkText.trim()) return [];
    const lines = bulkText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const parsed: Array<{
      fullName: string;
      email: string;
      role: UserRole;
      classLevel: 10 | 12 | null;
      section: string | null;
      subject: string | null;
      regNo: string | null;
    }> = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (
        i === 0 &&
        (line.toLowerCase().includes("email") || line.toLowerCase().includes("full name"))
      ) {
        continue;
      }
      const parts = line.split(",").map((p) => p.trim());
      if (parts.length < 2) continue;
      const fullName = parts[0] || "";
      const email = parts[1] || "";
      if (!fullName || !email || !email.includes("@")) continue;

      const rawRole = (parts[2] || "student").toLowerCase();
      const role: UserRole =
        rawRole === "teacher" || rawRole === "admin" ? rawRole : "student";

      const rawClass = parts[3];
      const classLevel: 10 | 12 | null =
        rawClass === "12" ? 12 : rawClass === "10" ? 10 : role === "student" ? 10 : null;

      let section: string | null = null;
      let subject: string | null = null;
      if (role === "teacher") {
        subject = parts[4] || "Mathematics";
      } else {
        section = parts[4] || "A";
      }

      const regNo = parts[5] || null;

      parsed.push({
        fullName,
        email,
        role,
        classLevel,
        section,
        subject,
        regNo,
      });
    }

    return parsed;
  }, [bulkText]);

  // Handler for adding a single user
  async function handleCreateSingleUser(e: React.FormEvent) {
    e.preventDefault();
    if (submittingAdd) return;
    setAddError("");
    setSubmittingAdd(true);

    try {
      const token = await getAccessToken();
      const res = await fetch("/api/admin/users", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          fullName: newName.trim(),
          email: newEmail.trim().toLowerCase(),
          role: newRole,
          classLevel: newRole === "teacher" ? null : newClassLevel,
          section: newRole === "teacher" ? null : newSection,
          subject: newRole === "teacher" ? newSubject : null,
          regNo: newRegNo.trim() || undefined,
        }),
      });

      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        user?: AdminUser;
        error?: string;
      };

      if (!res.ok || !json.user) {
        throw new Error(json.error ?? "Failed to create user.");
      }

      const createdUser = json.user;
      setUsers((prev) => [createdUser, ...prev]);
      setSummary((prev) => ({
        ...prev,
        total: prev.total + 1,
        students: prev.students + (createdUser.role === "student" ? 1 : 0),
        teachers: prev.teachers + (createdUser.role === "teacher" ? 1 : 0),
        admins: prev.admins + (createdUser.role === "admin" ? 1 : 0),
        class10: prev.class10 + (createdUser.class_level === 10 ? 1 : 0),
        class12: prev.class12 + (createdUser.class_level === 12 ? 1 : 0),
      }));

      setNotice(
        `Successfully added ${createdUser.role.toUpperCase()} "${createdUser.full_name}" (${createdUser.email}).`
      );
      setShowAddModal(false);
      // Reset form fields
      setNewName("");
      setNewEmail("");
      setNewRole("student");
      setNewClassLevel(10);
      setNewSection("A");
      setNewSubject("Mathematics");
      setNewRegNo("");
    } catch (err) {
      setAddError(err instanceof Error ? err.message : "Failed to create user.");
    } finally {
      setSubmittingAdd(false);
    }
  }

  // Handler for bulk user import
  async function handleImportBulkUsers() {
    if (submittingAdd || parsedBulkUsers.length === 0) return;
    setAddError("");
    setSubmittingAdd(true);

    try {
      const token = await getAccessToken();
      const res = await fetch("/api/admin/users", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          users: parsedBulkUsers,
        }),
      });

      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        createdCount?: number;
        users?: AdminUser[];
        errors?: Array<{ email?: string; error: string }>;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(json.error ?? "Bulk import failed.");
      }

      const importedUsers = json.users ?? [];
      const errList = json.errors ?? [];

      if (importedUsers.length > 0) {
        setUsers((prev) => [...importedUsers, ...prev]);
        setSummary((prev) => {
          let sCount = 0;
          let tCount = 0;
          let aCount = 0;
          let c10 = 0;
          let c12 = 0;
          for (const u of importedUsers) {
            if (u.role === "student") sCount++;
            else if (u.role === "teacher") tCount++;
            else if (u.role === "admin") aCount++;
            if (u.class_level === 10) c10++;
            else if (u.class_level === 12) c12++;
          }
          return {
            ...prev,
            total: prev.total + importedUsers.length,
            students: prev.students + sCount,
            teachers: prev.teachers + tCount,
            admins: prev.admins + aCount,
            class10: prev.class10 + c10,
            class12: prev.class12 + c12,
          };
        });
      }

      if (errList.length > 0) {
        setNotice(
          `Imported ${importedUsers.length} user(s). Note: ${errList.length} could not be imported (e.g. ${errList[0].email}: ${errList[0].error}).`
        );
      } else {
        setNotice(`Successfully imported all ${importedUsers.length} user accounts!`);
      }

      setShowAddModal(false);
      setBulkText("");
    } catch (err) {
      setAddError(err instanceof Error ? err.message : "Bulk import failed.");
    } finally {
      setSubmittingAdd(false);
    }
  }

  const displayedUsers = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (statusFilter === "active" && u.is_suspended) return false;
      if (statusFilter === "suspended" && !u.is_suspended) return false;
      if (classFilter === "10" && u.class_level !== 10) return false;
      if (classFilter === "12" && u.class_level !== 12) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${u.full_name} ${u.email} ${u.reg_no ?? ""} ${u.role}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, roleFilter, statusFilter, classFilter, search]);

  return (
    <div className="tch-content">
      {/* Top KPI Cards */}
      <section className="tch-sec" aria-label="User Directory Summary">
        <div className="tch-stats">
          <div className="card tch-stat" style={{ ["--accent" as string]: "var(--yellow)" }}>
            <span className="tch-stat-ico">
              <Icon name="users" size={20} />
            </span>
            <span className="tch-stat-num">{summary.total}</span>
            <span className="tch-stat-label">Total Accounts</span>
            <span className="tch-stat-sub">
              {summary.class10} Class 10 · {summary.class12} Class 12
            </span>
          </div>

          <div className="card tch-stat" style={{ ["--accent" as string]: "var(--sage)" }}>
            <span className="tch-stat-ico">
              <Icon name="study" size={20} />
            </span>
            <span className="tch-stat-num">{summary.students}</span>
            <span className="tch-stat-label">Students</span>
            <span className="tch-stat-sub">Active board exam learners</span>
          </div>

          <div className="card tch-stat" style={{ ["--accent" as string]: "var(--orange)" }}>
            <span className="tch-stat-ico">
              <Icon name="sparkle" size={20} />
            </span>
            <span className="tch-stat-num">{summary.teachers}</span>
            <span className="tch-stat-label">Teachers</span>
            <span className="tch-stat-sub">Teaching staff on the platform</span>
          </div>

          <div className="card tch-stat" style={{ ["--accent" as string]: "var(--yellow)" }}>
            <span className="tch-stat-ico">
              <Icon name="target" size={20} />
            </span>
            <span className="tch-stat-num">{summary.admins}</span>
            <span className="tch-stat-label">Admins</span>
            <span className="tch-stat-sub">{summary.suspended} suspended</span>
          </div>
        </div>
      </section>

      {/* Search & Filter Control Card */}
      <section className="card tch-block" style={{ maxWidth: "1000px" }}>
        <div className="tch-block-head adm-toolbar">
          <div className="adm-block-head-text">
            <span className="tch-stat-ico" style={{ margin: 0 }}>
              <Icon name="users" size={20} />
            </span>
            <div>
              <h2>User &amp; Role Directory</h2>
              <p className="muted tch-lead">
                Add students &amp; teachers, promote roles, reassign CBSE Class 10 &amp; 12 sections, reset progress, or purge accounts.
              </p>
            </div>
          </div>

          <div className="adm-toolbar-group">
            <button
              type="button"
              className="btn btn-primary small"
              onClick={() => {
                setShowAddModal(true);
                setAddTab("single");
                setAddError("");
              }}
              style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
            >
              <Icon name="plus" size={16} />
              <span>Add User</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary small"
              onClick={() => {
                setShowAddModal(true);
                setAddTab("bulk");
                setAddError("");
              }}
              style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
            >
              <Icon name="upload" size={16} />
              <span>Bulk Import</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary small"
              onClick={() => void fetchUsers(true)}
              disabled={loading}
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>

        {/* Search Input + Role Pills + Class Pills */}
        <div className="adm-filter-stack">
          <input
            type="search"
            className="tch-input adm-search"
            placeholder="Search by student/teacher name, email, registration number or Employee ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search users by name or email"
          />

          <div className="adm-filter-row">
            {/* Role Filter Pills */}
            <div className="tch-chips adm-filter-group">
              {ROLE_FILTERS.map((rf) => (
                <button
                  key={rf.id}
                  type="button"
                  className="tch-chip"
                  aria-pressed={roleFilter === rf.id}
                  onClick={() => {
                    setRoleFilter(rf.id);
                    if (rf.id === "admin") setClassFilter("all");
                  }}
                  style={{ minHeight: "38px", padding: "0 0.9rem", fontSize: "0.85rem" }}
                >
                  <span>{rf.label}</span>
                </button>
              ))}
            </div>

            {/* Status Filter Pills */}
            <div className="tch-chips adm-filter-group">
              {STATUS_FILTERS.map((sf) => (
                <button
                  key={sf.id}
                  type="button"
                  className="tch-chip"
                  aria-pressed={statusFilter === sf.id}
                  onClick={() => setStatusFilter(sf.id)}
                  style={{ minHeight: "38px", padding: "0 0.9rem", fontSize: "0.85rem" }}
                >
                  <span>{sf.label}</span>
                </button>
              ))}
            </div>

            {/* Class Filter Pills */}
            <div className="tch-chips adm-filter-group adm-filter-group--end adm-class-chips">
              {(
                [
                  { id: "all", label: "All Classes" },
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
                  style={{ minHeight: "38px", padding: "0 0.9rem", fontSize: "0.85rem" }}
                >
                  <span>{cf.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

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

        {/* Responsive Users Table */}
        <div className="tch-table-wrap" style={{ marginTop: "0.75rem" }}>
          <table className="tch-table">
            <thead>
              <tr>
                <th>User / Email</th>
                <th>Role (Promote / Demote)</th>
                <th>Class Level</th>
                <th>Section / Subject</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && displayedUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", padding: "2rem" }}>
                    Loading user profiles...
                  </td>
                </tr>
              ) : displayedUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", padding: "2.5rem" }}>
                    <p style={{ margin: "0 0 0.85rem 0", color: "var(--ink)" }}>
                      No users match the current search and class filters.
                    </p>
                    <button
                      type="button"
                      className="btn btn-primary small"
                      onClick={() => {
                        setShowAddModal(true);
                        setAddTab("single");
                        setAddError("");
                      }}
                      style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
                    >
                      <Icon name="plus" size={16} />
                      <span>Add New User</span>
                    </button>
                  </td>
                </tr>
              ) : (
                displayedUsers.map((u) => {
                  const isBusy = busyId === u.id;
                  return (
                    <tr
                      key={u.id}
                      style={{
                        opacity: u.is_suspended ? 0.68 : 1,
                      }}
                    >
                      {/* User Info */}
                      <td>
                        {editingUserId === u.id ? (
                          <div style={{ display: "grid", gap: "0.35rem", minWidth: "190px" }}>
                            <input
                              className="tch-input"
                              aria-label={`Name for ${u.full_name}`}
                              value={editDraft.full_name}
                              onChange={(e) => setEditDraft((draft) => ({ ...draft, full_name: e.target.value }))}
                              placeholder="Full name"
                              disabled={isBusy}
                            />
                            <input
                              className="tch-input"
                              aria-label={`Email for ${u.full_name}`}
                              type="email"
                              value={editDraft.email}
                              onChange={(e) => setEditDraft((draft) => ({ ...draft, email: e.target.value }))}
                              placeholder="Email"
                              disabled={isBusy}
                            />
                            <input
                              className="tch-input"
                              aria-label={`Registration number for ${u.full_name}`}
                              value={editDraft.reg_no}
                              onChange={(e) => setEditDraft((draft) => ({ ...draft, reg_no: e.target.value }))}
                              placeholder="Registration number"
                              disabled={isBusy}
                            />
                          </div>
                        ) : (
                          <>
                            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
                              <span style={{ fontWeight: 700, color: "var(--ink)" }}>
                                {u.full_name || "Unnamed User"}
                              </span>
                              <button
                                type="button"
                                className="btn btn-ghost small"
                                disabled={isBusy}
                                onClick={() => beginEditingUser(u)}
                                style={{ minHeight: "28px", padding: "0.15rem 0.45rem", fontSize: "0.75rem" }}
                              >
                                Edit details
                              </button>
                            </div>
                            <small style={{ display: "block" }}>
                              {u.email || "No email"}
                              {u.reg_no ? ` · Reg / Emp ID: ${u.reg_no}` : ""}
                            </small>
                          </>
                        )}
                      </td>

                      {/* Role Selector */}
                      <td>
                        <select
                          aria-label={`Role for ${u.full_name}`}
                          className="tch-input"
                          value={u.role}
                          disabled={isBusy}
                          onChange={(e) => {
                            const nextRole = e.target.value as UserRole;
                            void handlePatchUser(
                              u,
                              { role: nextRole },
                              `Updated ${u.full_name}'s role to ${nextRole.toUpperCase()}.`
                            );
                          }}
                          style={{
                            padding: "0.35rem 0.6rem",
                            fontSize: "0.86rem",
                            fontWeight: 700,
                            minWidth: "125px",
                          }}
                        >
                          <option value="student">Student</option>
                          <option value="teacher">Teacher</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>

                      {/* Class Level Selector */}
                      <td>
                        {u.role === "admin" ? (
                          <span>NULL</span>
                        ) : (
                          <div style={{ display: "inline-flex", gap: "0.35rem" }}>
                            {([10, 12] as const).map((cls) => (
                              <button
                                key={cls}
                                type="button"
                                className="tch-chip"
                                aria-pressed={u.class_level === cls}
                                disabled={isBusy}
                                onClick={() =>
                                  void handlePatchUser(
                                    u,
                                    { class_level: cls },
                                    `Reassigned ${u.full_name} to Class ${cls}.`
                                  )
                                }
                                style={{
                                  minHeight: "32px",
                                  padding: "0 0.65rem",
                                  fontSize: "0.8rem",
                                }}
                              >
                                Class {cls}
                              </button>
                            ))}
                          </div>
                        )}
                      </td>

                      {/* Section (for students/admins) or Subject (for teachers) */}
                      <td>
                        {u.role === "admin" ? (
                          <span>NULL</span>
                        ) : u.role === "teacher" ? (
                          <>
                          <select
                            aria-label={`Subject for teacher ${u.full_name}`}
                            className="tch-input"
                            value={u.subject ?? "Mathematics"}
                            disabled={isBusy}
                            onChange={(e) =>
                              void handlePatchUser(
                                u,
                                { subject: e.target.value },
                                `Updated teacher subject for ${u.full_name} to ${e.target.value}.`
                              )
                            }
                            style={{
                              padding: "0.35rem 0.6rem",
                              fontSize: "0.85rem",
                              minWidth: "135px",
                            }}
                          >
                            {TEACHER_SUBJECTS.map((sub) => (
                              <option key={sub} value={sub}>
                                {sub}
                              </option>
                            ))}
                          </select>
                          <TeacherClasses teacherId={u.id} name={u.full_name} />
                          </>
                        ) : (
                          <select
                            aria-label={`Section for ${u.full_name}`}
                            className="tch-input"
                            value={u.section ?? "A"}
                            disabled={isBusy}
                            onChange={(e) =>
                              void handlePatchUser(
                                u,
                                { section: e.target.value },
                                `Assigned ${u.full_name} to Section ${e.target.value}.`
                              )
                            }
                            style={{
                              padding: "0.35rem 0.6rem",
                              fontSize: "0.85rem",
                              minWidth: "95px",
                            }}
                          >
                            {SECTIONS.map((sec) => (
                              <option key={sec} value={sec}>
                                Sec {sec}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>

                      {/* Suspension Status */}
                      <td>
                        <button
                          type="button"
                          className={`tch-tag ${u.is_suspended ? "mid" : "ok"}`}
                          disabled={isBusy}
                          onClick={() => {
                            setSuspendError("");
                            setSuspendTarget(u);
                          }}
                          style={{ cursor: "pointer" }}
                          title={
                            u.is_suspended
                              ? `Suspended${u.suspension_reason ? `: ${u.suspension_reason}` : ""}. Click to restore.`
                              : "Click to suspend this account (you will write the reason)"
                          }
                        >
                          {u.is_suspended ? "Suspended" : "Active"}
                        </button>
                      </td>

                      {/* Reset Progress & Delete User Actions */}
                      <td>
                        <div className="tch-actions">
                          {editingUserId === u.id ? (
                            <>
                              <button
                                type="button"
                                className="btn btn-primary small"
                                disabled={isBusy}
                                onClick={() => {
                                  const fullName = editDraft.full_name.trim();
                                  const email = editDraft.email.trim().toLowerCase();
                                  if (!fullName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                                    setError("Enter a name and a valid email address.");
                                    return;
                                  }
                                  void handlePatchUser(
                                    u,
                                    {
                                      full_name: fullName,
                                      email,
                                      reg_no: editDraft.reg_no.trim() || null,
                                    },
                                    `Updated profile details for ${fullName}.`
                                  ).then((saved) => {
                                    if (saved) setEditingUserId("");
                                  });
                                }}
                                style={{ minHeight: "34px", fontSize: "0.8rem" }}
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost small"
                                disabled={isBusy}
                                onClick={() => setEditingUserId("")}
                                style={{ minHeight: "34px", fontSize: "0.8rem" }}
                              >
                                Cancel
                              </button>
                            </>
                          ) : null}
                          <button
                            type="button"
                            className="btn btn-secondary small"
                            disabled={isBusy}
                            onClick={() =>
                              setConfirmModal({
                                action: "reset_progress",
                                user: u,
                              })
                            }
                            style={{ minHeight: "34px", fontSize: "0.8rem" }}
                          >
                            Reset Progress
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost small"
                            disabled={isBusy}
                            onClick={() =>
                              setConfirmModal({
                                action: "delete_user",
                                user: u,
                              })
                            }
                            style={{
                              minHeight: "34px",
                              fontSize: "0.8rem",
                              color: "var(--orange)",
                            }}
                          >
                            Delete User
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add User Modal (Single & Bulk) */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-user-modal-title"
          className="adm-modal adm-modal--blur"
        >
          <div className="card tch-block adm-modal-card">
            {/* Modal Header */}
            <div className="adm-modal-head">
              <div className="adm-item-copy">
                <h3 id="add-user-modal-title" style={{ margin: 0, fontSize: "1.35rem" }}>
                  Add Users to Platform
                </h3>
                <p className="muted" style={{ margin: "0.25rem 0 0 0", fontSize: "0.85rem" }}>
                  Register students, teachers, or administrators for CBSE Class 10 &amp; 12.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-ghost small"
                onClick={() => setShowAddModal(false)}
                aria-label="Close modal"
                style={{ padding: "0.25rem", minHeight: "auto" }}
              >
                <Icon name="close" size={20} />
              </button>
            </div>

            {/* Mode Switcher Tabs */}
            <div className="tch-chips adm-modal-tabs">
              <button
                type="button"
                className="tch-chip"
                aria-pressed={addTab === "single"}
                onClick={() => {
                  setAddTab("single");
                  setAddError("");
                }}
                style={{ minHeight: "36px", padding: "0 1rem", fontSize: "0.85rem" }}
              >
                <Icon name="users" size={16} />
                <span>Single User</span>
              </button>
              <button
                type="button"
                className="tch-chip"
                aria-pressed={addTab === "bulk"}
                onClick={() => {
                  setAddTab("bulk");
                  setAddError("");
                }}
                style={{ minHeight: "36px", padding: "0 1rem", fontSize: "0.85rem" }}
              >
                <Icon name="upload" size={16} />
                <span>Bulk Import (CSV / Roster)</span>
              </button>
            </div>

            {addError && (
              <p className="notice" role="alert" style={{ borderColor: "var(--orange)", marginBottom: "1rem" }}>
                {addError}
              </p>
            )}

            {/* Tab 1: Single User Form */}
            {addTab === "single" ? (
              <form onSubmit={handleCreateSingleUser} className="adm-form-stack">
                <div>
                  <label htmlFor="add-name" style={{ display: "block", fontWeight: 700, marginBottom: "0.35rem", fontSize: "0.85rem" }}>
                    Full Name <span style={{ color: "var(--orange)" }}>*</span>
                  </label>
                  <input
                    id="add-name"
                    type="text"
                    className="tch-input"
                    placeholder="e.g. Diya Sharma"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    style={{ width: "100%" }}
                  />
                </div>

                <div>
                  <label htmlFor="add-email" style={{ display: "block", fontWeight: 700, marginBottom: "0.35rem", fontSize: "0.85rem" }}>
                    Email Address <span style={{ color: "var(--orange)" }}>*</span>
                  </label>
                  <input
                    id="add-email"
                    type="email"
                    className="tch-input"
                    placeholder="e.g. diya.sharma@school.edu.in"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    style={{ width: "100%" }}
                  />
                  <small className="muted" style={{ display: "block", marginTop: "0.25rem", fontSize: "0.75rem" }}>
                    Users sign in with OTP sent to this email address.
                  </small>
                </div>

                <div className="adm-form-2col">
                  <div>
                    <label htmlFor="add-role" style={{ display: "block", fontWeight: 700, marginBottom: "0.35rem", fontSize: "0.85rem" }}>
                      Role <span style={{ color: "var(--orange)" }}>*</span>
                    </label>
                    <select
                      id="add-role"
                      className="tch-input"
                      value={newRole}
                      onChange={(e) => setNewRole(e.target.value as UserRole)}
                      style={{ width: "100%", fontWeight: 600 }}
                    >
                      <option value="student">Student</option>
                      <option value="teacher">Teacher</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: "block", fontWeight: 700, marginBottom: "0.35rem", fontSize: "0.85rem" }}>
                      Class Level
                    </label>
                    {newRole === "admin" ? (
                      <span>NULL</span>
                    ) : (
                      <select
                        id="add-class"
                        className="tch-input"
                        value={newClassLevel}
                        onChange={(e) => setNewClassLevel(Number(e.target.value) as 10 | 12)}
                        style={{ width: "100%" }}
                      >
                        <option value={10}>Class 10</option>
                        <option value={12}>Class 12</option>
                      </select>
                    )}
                  </div>
                </div>

                {newRole === "teacher" ? (
                  <div>
                    <label htmlFor="add-subject" style={{ display: "block", fontWeight: 700, marginBottom: "0.35rem", fontSize: "0.85rem" }}>
                      Teaching Subject <span style={{ color: "var(--orange)" }}>*</span>
                    </label>
                    <select
                      id="add-subject"
                      className="tch-input"
                      value={newSubject}
                      onChange={(e) => setNewSubject(e.target.value)}
                      style={{ width: "100%" }}
                    >
                      {TEACHER_SUBJECTS.map((sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : newRole === "student" ? (
                  <div>
                    <label htmlFor="add-section" style={{ display: "block", fontWeight: 700, marginBottom: "0.35rem", fontSize: "0.85rem" }}>
                      Class Section
                    </label>
                    <select
                      id="add-section"
                      className="tch-input"
                      value={newSection}
                      onChange={(e) => setNewSection(e.target.value)}
                      style={{ width: "100%" }}
                    >
                      {SECTIONS.map((sec) => (
                        <option key={sec} value={sec}>
                          Section {sec}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label style={{ display: "block", fontWeight: 700, marginBottom: "0.35rem", fontSize: "0.85rem" }}>
                      Class Section
                    </label>
                    <span>NULL</span>
                  </div>
                )}

                <div>
                  <label htmlFor="add-regno" style={{ display: "block", fontWeight: 700, marginBottom: "0.35rem", fontSize: "0.85rem" }}>
                    Registration / Roll Number
                  </label>
                  <input
                    id="add-regno"
                    type="text"
                    className="tch-input"
                    placeholder={
                      newRole === "teacher"
                        ? "e.g. TCH-MATH-01 (leave blank to auto-generate)"
                        : newRole === "admin"
                        ? "e.g. ADM-002 (leave blank to auto-generate)"
                        : `e.g. CBSE${newClassLevel}-001 (leave blank to auto-generate)`
                    }
                    value={newRegNo}
                    onChange={(e) => setNewRegNo(e.target.value)}
                    style={{ width: "100%" }}
                  />
                  <small className="muted" style={{ display: "block", marginTop: "0.25rem", fontSize: "0.75rem" }}>
                    Required for student login verification. If left empty, a unique registration number is auto-assigned.
                  </small>
                </div>

                <div className="adm-modal-actions">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowAddModal(false)}
                    disabled={submittingAdd}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={submittingAdd}
                  >
                    {submittingAdd ? "Creating User..." : "Add User"}
                  </button>
                </div>
              </form>
            ) : (
              /* Tab 2: Bulk CSV Import */
              <div className="adm-form-stack">
                <div className="adm-bulk-head">
                  <label htmlFor="bulk-csv" style={{ fontWeight: 700, fontSize: "0.85rem" }}>
                    Paste CSV Data or School Roster
                  </label>
                  <button
                    type="button"
                    className="btn btn-ghost small"
                    onClick={() => {
                      setBulkText(
                        `Full Name, Email, Role, Class, Section/Subject, Reg No\n` +
                        `Aarav Roy, aarav.roy@dps.edu.in, student, 10, A, CBSE10-101\n` +
                        `Meera Sen, meera.sen@dps.edu.in, student, 12, B, CBSE12-045\n` +
                        `Vivek Joshi, vivek.joshi@dps.edu.in, teacher, 10, Science, TCH-SCI-04\n` +
                        `Pooja Nair, pooja.nair@dps.edu.in, student, 10, C, CBSE10-102`
                      );
                    }}
                    style={{ fontSize: "0.8rem", textDecoration: "underline" }}
                  >
                    Load Sample Roster
                  </button>
                </div>

                <textarea
                  id="bulk-csv"
                  className="tch-input"
                  rows={6}
                  placeholder={`Full Name, Email, Role, Class, Section/Subject, Reg No\nAarav Roy, aarav.roy@dps.edu.in, student, 10, A, CBSE10-101`}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  style={{
                    width: "100%",
                    fontFamily: "monospace",
                    fontSize: "0.82rem",
                    resize: "vertical",
                  }}
                />

                <div className="adm-toolbar-group">
                  <label
                    className="btn btn-secondary small"
                    style={{ cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
                  >
                    <Icon name="upload" size={16} />
                    <span>Upload CSV File</span>
                    <input
                      type="file"
                      accept=".csv,text/csv,text/plain"
                      style={{ display: "none" }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = (ev) => {
                          const text = ev.target?.result;
                          if (typeof text === "string") {
                            setBulkText(text);
                          }
                        };
                        reader.readAsText(file);
                      }}
                    />
                  </label>
                  <small className="muted" style={{ fontSize: "0.78rem" }}>
                    Columns: Name, Email, Role (student/teacher/admin), Class (10/12), Section or Subject, Reg No.
                  </small>
                </div>

                {parsedBulkUsers.length > 0 && (
                  <div className="adm-bulk-preview">
                    <table className="tch-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Role</th>
                          <th>Class</th>
                          <th>Sec/Sub</th>
                          <th>Reg No</th>
                        </tr>
                      </thead>
                      <tbody>
                        {parsedBulkUsers.map((pu, i) => (
                          <tr key={i}>
                            <td>{pu.fullName}</td>
                            <td>{pu.email}</td>
                            <td>{pu.role}</td>
                            <td>{pu.role === "admin" ? "NULL" : pu.classLevel ? `Cls ${pu.classLevel}` : "-"}</td>
                            <td>{pu.role === "admin" ? "NULL" : pu.role === "teacher" ? pu.subject : pu.section}</td>
                            <td>{pu.regNo || "Auto"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="adm-bulk-foot">
                  <span className="muted" style={{ fontSize: "0.82rem" }}>
                    {parsedBulkUsers.length > 0
                      ? `${parsedBulkUsers.length} user(s) ready to import.`
                      : "Enter or upload user roster above."}
                  </span>
                  <div className="adm-bulk-actions">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setShowAddModal(false)}
                      disabled={submittingAdd}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={submittingAdd || parsedBulkUsers.length === 0}
                      onClick={() => void handleImportBulkUsers()}
                    >
                      {submittingAdd
                        ? "Importing..."
                        : `Import ${parsedBulkUsers.length} Users`}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Confirmation Modal for Reset Progress / Delete User */}
      {suspendTarget && (
        <SuspendDialog
          name={suspendTarget.full_name}
          suspended={suspendTarget.is_suspended}
          reason={suspendTarget.suspension_reason}
          by={suspendTarget.suspended_by}
          busy={busyId === suspendTarget.id}
          error={suspendError}
          onSuspend={(reason) => void submitSuspension(suspendTarget, reason)}
          onRestore={() => void submitSuspension(suspendTarget, null)}
          onCancel={() => setSuspendTarget(null)}
        />
      )}
      {confirmModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-modal-title"
          className="adm-modal"
        >
          <div className="card tch-block adm-modal-card adm-modal-card--sm">
            <h3 id="confirm-modal-title" style={{ marginTop: 0, fontSize: "1.25rem" }}>
              {confirmModal.action === "reset_progress"
                ? "Reset Student Progress?"
                : "Delete User Account Permanently?"}
            </h3>
            <p className="muted adm-item-copy" style={{ lineHeight: 1.5 }}>
              {confirmModal.action === "reset_progress" ? (
                <>
                  This will clear all submitted mock test attempts, saved in-progress
                  tests, and Question of the Day history for{" "}
                  <strong>{confirmModal.user.full_name}</strong> (
                  {confirmModal.user.email}). Their account profile will remain active.
                </>
              ) : (
                <>
                  This will permanently remove{" "}
                  <strong>{confirmModal.user.full_name}</strong> (
                  {confirmModal.user.email}) from Supabase Auth and{" "}
                  <code>public.profiles</code>. This action cannot be undone.
                </>
              )}
            </p>
            <div className="adm-modal-actions adm-modal-actions--center">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmModal(null)}
                disabled={busyId === confirmModal.user.id}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void executeConfirmAction()}
                disabled={busyId === confirmModal.user.id}
                style={{
                  background:
                    confirmModal.action === "delete_user"
                      ? "var(--orange)"
                      : undefined,
                }}
              >
                {busyId === confirmModal.user.id
                  ? "Working..."
                  : confirmModal.action === "reset_progress"
                  ? "Confirm Reset Progress"
                  : "Confirm Delete User"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
