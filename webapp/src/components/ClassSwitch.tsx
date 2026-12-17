"use client";

import RubberSegment from "@/components/reactbits/RubberSegment/RubberSegment";

/* Class 10 / Class 12 switch (ReactBits Rubber Segment). */
export default function ClassSwitch({ value, onChange }: { value: 10 | 12; onChange: (v: 10 | 12) => void }) {
  return (
    <RubberSegment
      items={[
        { value: "10", label: "Class 10" },
        { value: "12", label: "Class 12" },
      ]}
      value={String(value)}
      onChange={(v) => onChange(v === "12" ? 12 : 10)}
      thumbColor="var(--yellow)"
      trackColor="color-mix(in srgb, var(--ink) 12%, transparent)"
      textColor="var(--ink)"
      activeTextColor="var(--navy-deep)"
      aria-label="Class"
    />
  );
}
