"use client";

import dynamic from "next/dynamic";
import LatticeLoader from "@/components/reactbits/LatticeLoader/LatticeLoader";

const TutorChat = dynamic(() => import("@/components/TutorChat"), {
  loading: () => (
    <div className="center-page ai-panel" aria-busy="true">
      <LatticeLoader label="Loading AI Tutor" pattern="orbit" color="var(--yellow)" />
    </div>
  ),
});

export default function AiChatPage() {
  return <TutorChat />;
}
