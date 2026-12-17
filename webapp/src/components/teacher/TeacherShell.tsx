"use client";

import { useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "@/components/session";
import Icon from "@/components/Icon";
import SplitText from "@/components/reactbits/SplitText/SplitText";
import TextType from "@/components/reactbits/TextType/TextType";
import { useDashboardIntro } from "@/components/useDashboardIntro";
import {
  ClassChoiceProvider,
  OverviewProvider,
  useOverviewLoader,
  SUBJECT,
  TEACHER_SUBJECTS,
  TeacherSubjectProvider,
  useStored,
} from "@/components/teacher/teacher";

/* Shared frame for every teacher page (/teacher routes),
   with cheerful student-dashboard header, StatOrbs, and centered/scrollable class chips across mobile, tablet, and PC. */
export default function TeacherShell({ children }: { children: React.ReactNode }) {
  const session = useSession();
  const pathname = usePathname() ?? "";
  const [sel, setSel] = useStored<string>("boardprep.teacher.class", "all");
  const [previewSubject, setPreviewSubject] = useStored<string>(
    "boardprep.admin.teacher.subject",
    SUBJECT
  );
  const overview = useOverviewLoader();
  const classes = overview.data?.classes ?? [];
  const rootRef = useRef<HTMLDivElement>(null);
  useDashboardIntro(rootRef);

  const home =
    pathname === "/teacher" ||
    pathname === "/teacher/dashboard";
  const isUpload =
    pathname.endsWith("/mock") ||
    pathname.endsWith("/revision") ||
    pathname.includes("/upload") ||
    pathname.includes("/ai-chat");

  const teacherHubHref = "/teacher/dashboard";

  if (session.role !== "teacher" && !session.admin) {
    return (
      <div className="tch">
        <p className="notice">The teacher dashboard is a preview and is open to teachers and admins only for now.</p>
      </div>
    );
  }

  const isAdminPreview = session.role === "admin" || Boolean(session.admin);
  const teacherSubject = isAdminPreview ? previewSubject : session.subject || SUBJECT;
  const allCount = classes.reduce((n, c) => n + c.students, 0);

  return (
    <TeacherSubjectProvider value={teacherSubject}>
      <OverviewProvider value={overview}>
      <ClassChoiceProvider value={{ sel, setSel }}>
        <div className="stack sd tch" ref={rootRef}>
        {isAdminPreview && home && (
          <label
            className="tch-preview-subject"
            style={{ display: "flex", alignItems: "center", gap: "0.55rem", fontWeight: 700 }}
          >
            Preview subject
            <select
              className="tch-input"
              aria-label="Choose preview teacher subject"
              value={previewSubject}
              onChange={(event) => setPreviewSubject(event.target.value)}
            >
              {TEACHER_SUBJECTS.map((subject) => (
                <option key={subject} value={subject}>
                  {subject}
                </option>
              ))}
            </select>
          </label>
        )}

        {!home && (
          <div className="tch-back-wrap">
            <Link href={teacherHubHref} className="tch-back">
              <span style={{ display: "inline-flex", transform: "rotate(180deg)" }}>
                <Icon name="chevron" size={16} />
              </span>
              Back to Teacher Hub
            </Link>
          </div>
        )}

        <header className="sd-head tch-head">
          <div className="tch-head-text">
            <SplitText
              key={home ? "home" : "sub"}
              text={home ? `Hello, ${session.displayName}` : "Teacher Hub"}
              tag="h1"
              className="sd-title tch-title"
              splitType="chars"
              effect="rise"
              trigger="load"
            />
            <TextType
              as="p"
              className="muted sd-sub tch-subline"
              text={`${teacherSubject} · ${classes.length} ${classes.length === 1 ? "class" : "classes"} · ${allCount} ${allCount === 1 ? "student" : "students"}`}
              typingSpeed={20}
              initialDelay={400}
              showCursor={false}
              loop={false}
            />
          </div>

        </header>

        {!isUpload && (
          <div className="tch-chips" role="group" aria-label="Choose a class">
            {[
              { id: "all", name: "All classes", count: allCount },
              ...classes.map((c) => ({ id: c.id, name: `Class ${c.name}`, count: c.students })),
            ].map((c) => (
              <button
                key={c.id}
                type="button"
                className="tch-chip"
                aria-pressed={sel === c.id}
                onClick={() => setSel(c.id)}
              >
                <span>{c.name}</span>
                <small className="tch-chip-count">{c.count}</small>
              </button>
            ))}
          </div>
        )}

        {children}
        </div>
      </ClassChoiceProvider>
      </OverviewProvider>
    </TeacherSubjectProvider>
  );
}