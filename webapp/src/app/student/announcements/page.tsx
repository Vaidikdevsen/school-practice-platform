"use client";

import StudentAnnouncements from "@/components/StudentAnnouncements";
import SplitText from "@/components/reactbits/SplitText/SplitText";
import { useClassLevel } from "@/lib/useClassLevel";

export default function StudentAnnouncementsPage() {
  const [classLevel] = useClassLevel();

  return (
    <div className="stack sd">
      <header className="sd-head">
        <div>
          <SplitText
            text="Announcements"
            tag="h1"
            className="sd-title"
            splitType="chars"
            effect="rise"
            trigger="load"
          />
          <p className="muted sd-sub">
            Current announcements for your class. Expired and inactive notices are hidden.
          </p>
        </div>
      </header>

      <StudentAnnouncements classLevel={classLevel} showEmptyState hideTitle />
    </div>
  );
}
