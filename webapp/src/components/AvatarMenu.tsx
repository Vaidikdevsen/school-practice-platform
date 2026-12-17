"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { AppRole } from "@/lib/types";

const items: Record<AppRole, { href: string; label: string }[]> = {
  student: [
    { href: "/student/profile", label: "Profile" },
    { href: "/student/results", label: "My results" },
  ],
  teacher: [
    { href: "/teacher/dashboard", label: "Teacher dashboard" },
  ],
  admin: [
    { href: "/admin", label: "Admin Dashboard" },
    { href: "/admin/users", label: "Admin: Users & Roles" },
    { href: "/admin/curriculum", label: "Admin: Curriculum" },
    { href: "/admin/storage", label: "Admin: Storage Hub" },
    { href: "/teacher", label: "Teacher View" },
    { href: "/student/dashboard", label: "Student View" },
  ],
};

/* Opens on hover, and on click or keyboard for touch screens. Closes on Escape or a click outside. */
export default function AvatarMenu({
  name,
  role,
  admin,
  onLogout,
}: {
  name: string;
  role: AppRole;
  admin?: boolean;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [light, setLight] = useState(true);
  const ref = useRef<HTMLDivElement>(null);

  // Read the current theme each time the menu opens, so it always matches what the page shows.
  useEffect(() => {
    if (open) setLight(document.documentElement.dataset.theme !== "dark");
  }, [open]);

  function changeTheme() {
    const next = !light;
    setLight(next);
    document.documentElement.dataset.theme = next ? "light" : "dark";
    try {
      localStorage.setItem("boardprep.theme", next ? "light" : "dark");
    } catch {
      /* the choice just is not remembered */
    }
  }

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const menuLinks =
    admin && role !== "admin" ? items.admin : items[role] ?? items.student;

  return (
    <div
      ref={ref}
      className="avatar-wrap"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        className="avatar"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${name}`}
        onClick={() => setOpen(true)}
      >
        {(name || "U").charAt(0).toUpperCase()}
      </button>
      {open && (
        <div className="menu" role="menu">
          <div className="menu-head">
            <strong style={{ color: "var(--ink)" }}>{name}</strong>
            <span className="muted" style={{ textTransform: "capitalize" }}>
              {admin ? "admin" : role}
            </span>
          </div>
          {menuLinks.map((i) => (
            <Link
              key={i.href}
              href={i.href}
              role="menuitem"
              onClick={() => setOpen(false)}
            >
              {i.label}
            </Link>
          ))}
          <button type="button" role="menuitem" onClick={changeTheme}>
            Theme: {light ? "Light" : "Dark"} (switch to {light ? "dark" : "light"})
          </button>
          <button type="button" role="menuitem" onClick={onLogout}>
            Log out
          </button>
        </div>
      )}
    </div>
  );
}