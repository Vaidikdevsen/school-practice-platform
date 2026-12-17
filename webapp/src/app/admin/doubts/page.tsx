"use client";

import dynamic from "next/dynamic";
import LatticeLoader from "@/components/reactbits/LatticeLoader/LatticeLoader";

const AdminDoubts = dynamic(() => import("@/components/AdminDoubts"), {
  loading: () => (
    <div className="center-page" aria-busy="true">
      <LatticeLoader label="Loading Doubts Audit" pattern="spiral" color="var(--yellow)" />
    </div>
  ),
});

export default function AdminDoubtsRoutePage() {
  return <AdminDoubts />;
}
