"use client";

import { useEffect } from "react";
import FailSafe from "@/components/FailSafe";
import { OFFLINE_TIPS } from "@/components/OfflineGate";

/*
 * The page the service worker shows when a page cannot be fetched without a connection.
 * It reloads by itself as soon as the connection is back.
 */
export default function OfflinePage() {
  useEffect(() => {
    const back = () => window.location.reload();
    window.addEventListener("online", back);
    return () => window.removeEventListener("online", back);
  }, []);

  return (
    <FailSafe video mascot="study" title="You are offline" message="We cannot reach BoardPrep right now. Nothing is lost, and this page reloads by itself when you are back online." tips={OFFLINE_TIPS}>
      <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
        Try again
      </button>
    </FailSafe>
  );
}
