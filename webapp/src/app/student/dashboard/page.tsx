"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSession } from "@/components/session";
import QuestionRibbon from "@/components/QuestionRibbon";
import StudentAnnouncements from "@/components/StudentAnnouncements";
import Icon, { type IconName } from "@/components/Icon";
import SplitText from "@/components/reactbits/SplitText/SplitText";
import OfferFrame from "@/components/OfferFrame";
import GlareHover from "@/components/reactbits/GlareHover/GlareHover";
import AnimatedContent from "@/components/reactbits/AnimatedContent/AnimatedContent";
import TextType from "@/components/reactbits/TextType/TextType";
import { useDashboardIntro } from "@/components/useDashboardIntro";
import type { DoodleName } from "@/components/CardDoodle";
import { useClassLevel } from "@/lib/useClassLevel";
import { loadAttempts } from "@/lib/store";
import { REVISION_THRESHOLD } from "@/lib/scoring";
import { chapterName, subjects, testById } from "@/data/contentMeta";
import { loadStudentAnnouncements } from "@/lib/announcements";
import { loadStudentQotd } from "@/lib/qotd";
import { loadStudentSection } from "@/lib/profile";
import { fetchMocks, fetchResults, findTestTitleById, getCachedResults, getInitialMockById } from "@/lib/mocks";
import type { Attempt } from "@/lib/types";

const CardDoodle = dynamic(() => import("@/components/CardDoodle"), { ssr: false });

const barClass = (pct: number) => (pct >= 75 ? "" : pct >= REVISION_THRESHOLD ? "blue" : "copper");

type Tone = "emerald" | "blue" | "sand" | "copper" | "highlight";

const offerings: { href: string; label: string; note: string; icon: IconName; tone: Tone; doodle: DoodleName }[] = [
  { href: "/student/pyqs", label: "Previous-year papers", note: "Original CBSE PDFs", icon: "questions", tone: "emerald", doodle: "book" },
  { href: "/student/mock-tests", label: "Mock tests", note: "Full timed papers", icon: "mock", tone: "highlight", doodle: "clip" },
  { href: "/student/revision", label: "Revision", note: "Cheat sheets and short videos", icon: "revision", tone: "sand", doodle: "bulb" },
  { href: "/student/results", label: "My results", note: "Every test you took", icon: "results", tone: "copper", doodle: "chart" },
  { href: "/student/announcements", label: "Announcements", note: "School updates and notices", icon: "megaphone", tone: "blue", doodle: "wave" },
];

const learn: typeof offerings = [
  { href: "/student/doubts", label: "Doubts", note: "Write what you could not understand", icon: "doubt", tone: "highlight", doodle: "pencil" },
  { href: "/student/books", label: "Digital books", note: "Read your books on screen", icon: "book", tone: "blue", doodle: "book" },
];

/* One row of linked boxes. Each box is a ReactBits Glare Hover card. */
function OfferGrid({ items, two, three }: { items: typeof offerings; two?: boolean; three?: boolean }) {
  return (
    <div className={`sd-offers${two ? " two" : three ? " three" : ""}`}>
      {items.map((o) => (
        <OfferFrame key={o.label}>
          <GlareHover
            className="rb-box"
            width="100%"
            height="100%"
            background="transparent"
            borderColor="transparent"
            borderRadius="12px"
            glareColor="#f6e7d6"
            glareOpacity={0.22}
          >
            <Link
              href={o.href}
              className={`offer tinted a-${o.tone} has-doodle`}
              style={{ width: "100%", height: "100%" }}
            >
              <CardDoodle name={o.doodle} />
              <span className="offer-ico">
                <Icon name={o.icon} />
              </span>
              <span>
                <strong>{o.label}</strong>
                <small>{o.note}</small>
              </span>
              <span className="chev">
                <Icon name="chevron" size={18} />
              </span>
            </Link>
          </GlareHover>
        </OfferFrame>
      ))}
    </div>
  );
}

export default function StudyPage() {
  const session = useSession();
  const isAdminPreview = session.role === "admin" || Boolean(session.admin);
  const [classLevel, setClassLevel] = useClassLevel({ syncProfile: !isAdminPreview });
  const [previewSection, setPreviewSection] = useState("A");
  const [attempts, setAttempts] = useState<Attempt[] | null>(() => {
    if (typeof window === "undefined") return null;
    const local = loadAttempts(session.userId);
    const cached = getCachedResults();
    const seen = new Set(cached.map((r) => r.id));
    return [...cached, ...local.filter((l) => !seen.has(l.id))];
  });
  const rootRef = useRef<HTMLDivElement>(null);
  useDashboardIntro(rootRef);

  useEffect(() => {
    if (!isAdminPreview) return;
    try {
      const saved = localStorage.getItem("boardprep.admin.student.section");
      if (saved && ["A", "B", "C", "D"].includes(saved)) setPreviewSection(saved);
    } catch {
      // Preview controls remain usable for this visit if storage is unavailable.
    }
  }, [isAdminPreview]);

  useEffect(() => {
    let active = true;
    const local = loadAttempts(session.userId);
    const cached = getCachedResults();
    const merge = (rem: Attempt[]) => {
      const seen = new Set(rem.map((r) => r.id));
      return [...rem, ...local.filter((l) => !seen.has(l.id))];
    };
    setAttempts(merge(cached));

    // Fetch profile, announcements, QOTD, mock metadata, and results concurrently in parallel
    void Promise.allSettled([
      fetchResults((synced) => {
        if (active && Array.isArray(synced)) setAttempts(merge(synced));
      }).then((remote) => {
        if (active && Array.isArray(remote) && remote.length > 0) {
          setAttempts(merge(remote));
        }
      }),
      loadStudentAnnouncements(classLevel),
      loadStudentQotd(classLevel),
      fetchMocks({ classLevel }),
      loadStudentSection(session.userId),
    ]);

    return () => {
      active = false;
    };
  }, [session.userId, classLevel]);

  const classChapterIds = useMemo(
    () =>
      new Set(
        subjects
          .filter((s) => s.classLevel === classLevel)
          .flatMap((s) => s.chapters.map((c) => c.id))
      ),
    [classLevel]
  );

  const classAttempts = useMemo(
    () =>
      (attempts ?? []).filter((a) => {
        if (a.classLevel === 10 || a.classLevel === 12) return a.classLevel === classLevel;
        const t = getInitialMockById(a.testId) ?? testById(a.testId);
        if (t) return t.classLevel === classLevel;
        return a.result.topics.some((top) => classChapterIds.has(top.chapterId));
      }),
    [attempts, classLevel, classChapterIds]
  );

  const topics = useMemo(() => {
    const totals = new Map<string, { earned: number; total: number }>();
    classAttempts.forEach((a) =>
      a.result.topics.forEach((t) => {
        if (!classChapterIds.has(t.chapterId)) return;
        const row = totals.get(t.chapterId) ?? { earned: 0, total: 0 };
        row.earned += t.earned;
        row.total += t.total;
        totals.set(t.chapterId, row);
      })
    );
    return [...totals.entries()]
      .map(([chapterId, v]) => ({
        chapterId,
        name: chapterName(chapterId),
        percentage: v.total === 0 ? 0 : Math.round((v.earned / v.total) * 100),
      }))
      .sort((a, b) => a.percentage - b.percentage);
  }, [classAttempts, classChapterIds]);

  const weak = topics.filter((t) => t.percentage < REVISION_THRESHOLD);

  return (
    <div className="stack sd" ref={rootRef}>
      <header className="sd-head">
        <div>
          <SplitText
            text="Study"
            tag="h1"
            className="sd-title"
            splitType="chars"
            effect="rise"
            trigger="load"
          />
          <TextType
            as="p"
            className="muted sd-sub"
            text="Pick a practice area, or take today's question on the ribbon."
            typingSpeed={22}
            initialDelay={500}
            showCursor={false}
            loop={false}
          />
        </div>
        {isAdminPreview && (
          <div
            className="sd-preview-controls"
            role="group"
            aria-label="Student preview settings"
          >
            <label className="sd-preview-label">
              Preview class
              <select
                className="sd-preview-select"
                aria-label="Choose student preview class"
                value={classLevel}
                onChange={(event) => setClassLevel(event.target.value === "12" ? 12 : 10)}
              >
                <option value={10}>Class 10</option>
                <option value={12}>Class 12</option>
              </select>
            </label>
            <label className="sd-preview-label">
              Preview section
              <select
                className="sd-preview-select"
                aria-label="Choose student preview section"
                value={previewSection}
                onChange={(event) => {
                  const section = event.target.value;
                  setPreviewSection(section);
                  try {
                    localStorage.setItem("boardprep.admin.student.section", section);
                  } catch {
                    // Preview controls remain usable for this visit if storage is unavailable.
                  }
                }}
              >
                {["A", "B", "C", "D"].map((section) => (
                  <option key={section} value={section}>Section {section}</option>
                ))}
              </select>
            </label>
          </div>
        )}
      </header>

      <QuestionRibbon userId={session.userId} classLevel={classLevel} />

      <StudentAnnouncements classLevel={classLevel} pinnedOnly />

      <section aria-labelledby="practice-title">
        <h2 id="practice-title">Practice</h2>
        <OfferGrid items={offerings} three />
      </section>

      <section aria-labelledby="learn-title">
        <h2 id="learn-title">Learn and ask</h2>
        <OfferGrid items={learn} two />
      </section>

      {(topics.length > 0 || weak.length > 0) && (
        <div className="grid2 sd-grid">
          {topics.length > 0 && (
            <AnimatedContent
              className="rb-scroll"
              distance={48}
              duration={0.8}
              ease="power3.out"
              threshold={0.12}
            >
              <section className="card tinted a-blue has-doodle" aria-labelledby="sd-topics">
                <CardDoodle name="atom" />
                <div className="sd-card-head">
                  <p className="label" id="sd-topics">
                    Topic performance
                  </p>
                </div>
                <ul className="sd-topics">
                  {topics.map((t) => (
                    <li key={t.chapterId}>
                      <div className="sd-topic-head">
                        <span className="sd-topic-name">
                          {t.name}
                          {t.percentage < REVISION_THRESHOLD && (
                            <span className="sd-flag">Needs revision</span>
                          )}
                        </span>
                        <strong className="sd-topic-val">{t.percentage}%</strong>
                      </div>
                      <div
                        className={`bar ${barClass(t.percentage)}`}
                        role="img"
                        aria-label={`${t.name}: ${t.percentage} percent`}
                      >
                        <div style={{ width: `${t.percentage}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="muted sd-note">
                  Orange bars are under {REVISION_THRESHOLD} percent.
                </p>
              </section>
            </AnimatedContent>
          )}

          {weak.length > 0 && (
            <AnimatedContent
              className="rb-scroll"
              distance={48}
              duration={0.8}
              ease="power3.out"
              threshold={0.12}
            >
              <section className="card tinted a-copper has-doodle" aria-labelledby="sd-revise">
                <CardDoodle name="target" />
                <div className="sd-card-head">
                  <p className="label" id="sd-revise">
                    Recommended revision
                  </p>
                </div>
                <ul className="sd-list">
                  {weak.slice(0, 4).map((t) => (
                    <li key={t.chapterId}>
                      <Link href={`/student/revision?chapter=${t.chapterId}`}>{t.name}</Link>
                      <span className="sd-score" style={{ color: "var(--copper)" }}>
                        {t.percentage}%
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            </AnimatedContent>
          )}
        </div>
      )}

      {classAttempts.length > 0 && (
        <AnimatedContent
          className="rb-scroll"
          distance={48}
          duration={0.8}
          ease="power3.out"
          threshold={0.12}
        >
          <section className="card tinted a-emerald has-doodle" aria-labelledby="sd-recent">
            <CardDoodle name="wave" />
            <div className="sd-card-head">
              <p className="label" id="sd-recent">
                Recent activity
              </p>
            </div>
            <ul className="sd-list">
              {classAttempts.slice(0, 5).map((a) => (
                <li key={a.id}>
                  <Link href={`/student/results/${a.id}`}>
                    {a.testTitle ??
                      findTestTitleById(a.testId) ??
                      testById(a.testId)?.title ??
                      a.testId}
                  </Link>
                  <span className="sd-score">
                    {a.result.earned} of {a.result.total}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </AnimatedContent>
      )}
    </div>
  );
}
