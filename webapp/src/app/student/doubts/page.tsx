"use client";

import dynamic from "next/dynamic";
import LatticeLoader from "@/components/reactbits/LatticeLoader/LatticeLoader";

const DoubtBoard = dynamic(() => import("@/components/DoubtBoard"), {
  loading: () => (
    <div className="center-page" aria-busy="true">
      <LatticeLoader label="Loading Doubts" pattern="spiral" color="var(--yellow)" />
    </div>
  ),
});

export default function DoubtsPage() {
  return <DoubtBoard />;
}
