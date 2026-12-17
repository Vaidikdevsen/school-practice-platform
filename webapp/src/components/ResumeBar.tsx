"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/Icon";
import { testById } from "@/data/contentMeta";
import { getInitialMockById } from "@/lib/mocks";
import { loadProgress, type Progress } from "@/lib/progress";

const pad = (n: number) => String(n).padStart(2, "0");

/** Floating bar that offers to continue a test that was left unfinished. */
export default function ResumeBar({ userId }: { userId: string }) {
  const pathname = usePathname() ?? "";
  const [progress, setProgress] = useState<Progress | null>(null);
  const [now, setNow] = useState(0);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const read = () => {
      setProgress(loadProgress(userId));
      setNow(Date.now());
    };
    read();
    const id = setInterval(read, 1000);
    return () => clearInterval(id);
  }, [userId, pathname]);

  const test = progress ? (getInitialMockById(progress.testId) ?? testById(progress.testId)) : undefined;
  if (!progress || !test || hidden || progress.endsAt <= now || pathname.startsWith("/student/tests/")) return null;

  const left = Math.ceil((progress.endsAt - now) / 1000);
  return (
    <div className="resume" role="status">
      <span className="offer-ico" style={{ width: 40, height: 40 }}>
        <Icon name="play" />
      </span>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 600 }}>{test.title}</div>
        <div className="muted">
          Question {progress.index + 1} of {test.questionIds.length}, {pad(Math.floor(left / 60))}:{pad(left % 60)} left
        </div>
      </div>
      <Link href={`/student/tests/${test.id}`} className="btn btn-primary" style={{ marginLeft: "auto" }}>
        Resume
      </Link>
      <button type="button" className="btn btn-ghost" style={{ minHeight: 36, padding: "0 0.6rem" }} onClick={() => setHidden(true)} aria-label="Hide for now">
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}