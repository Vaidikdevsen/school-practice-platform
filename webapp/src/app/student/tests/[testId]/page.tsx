"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import LatticeLoader from "@/components/reactbits/LatticeLoader/LatticeLoader";
import { fetchMockById, getInitialMockById } from "@/lib/mocks";
import type { Test } from "@/lib/types";

const TestRunner = dynamic(() => import("@/components/TestRunner"), {
  loading: () => (
    <div className="center-page" aria-busy="true">
      <LatticeLoader label="Loading test" pattern="spiral" color="var(--yellow)" />
    </div>
  ),
});

export default function TestPage() {
  const testId = useParams<{ testId: string }>()?.testId ?? "";
  const [test, setTest] = useState<Test | null>(() =>
    testId ? getInitialMockById(testId) : null
  );
  const [loading, setLoading] = useState<boolean>(() =>
    testId ? getInitialMockById(testId) === null : false
  );

  useEffect(() => {
    if (!testId) {
      setLoading(false);
      return;
    }
    const initial = getInitialMockById(testId);
    if (initial) {
      setTest(initial);
      setLoading(false);
    }
    let active = true;
    fetchMockById(testId, (synced) => {
      if (active) setTest(synced);
    })
      .then((t) => {
        if (active) setTest(t);
      })
      .catch(() => {
        if (active && !initial) setTest(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [testId]);

  if (loading) {
    return (
      <div className="center-page" aria-busy="true">
        <LatticeLoader label="Loading test" pattern="spiral" color="var(--yellow)" />
      </div>
    );
  }

  if (!test) {
    return (
      <div className="card">
        <h2>Test not found</h2>
        <p className="muted">This test does not exist. Pick one from the list.</p>
        <Link href="/student/mock-tests" className="btn btn-ghost">
          Back to mock tests
        </Link>
      </div>
    );
  }
  return <TestRunner test={test} />;
}
