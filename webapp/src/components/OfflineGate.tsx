"use client";

import { useEffect, useState } from "react";
import FailSafe from "@/components/FailSafe";

export const OFFLINE_TIPS = [
  "Check that Wi-Fi or mobile data is on.",
  "Move closer to your router, or switch networks.",
  "Your answers and progress are saved in this browser.",
];

/*
 * Watches the connection. When it drops, a full screen message covers the app so nothing looks frozen or broken;
 * when it returns, the message goes away by itself and a short "Back online" note appears.
 */
export default function OfflineGate() {
  const [offline, setOffline] = useState(false);
  const [back, setBack] = useState(false);
  const [checking, setChecking] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!navigator.onLine) setOffline(true);
    const goOffline = () => {
      setBack(false);
      setOffline(true);
    };
    const goOnline = () => {
      setOffline(false);
      setNote("");
      setBack(true);
    };
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);

  useEffect(() => {
    if (!back) return;
    const id = setTimeout(() => setBack(false), 3000);
    return () => clearTimeout(id);
  }, [back]);

  async function retry() {
    setChecking(true);
    setNote("");
    try {
      const response = await fetch("/api/health", { method: "HEAD", cache: "no-store" });
      if (!response.ok) throw new Error("Health check failed.");
      setOffline(false);
      setBack(true);
    } catch {
      setNote("Still no connection. We will keep trying.");
    }
    setChecking(false);
  }

  return (
    <>
      {offline && (
        <div className="fs-overlay">
          <FailSafe video mascot="study" title="You are offline" message="We cannot reach the internet right now. Nothing is lost, and this screen goes away on its own when you are back." tips={OFFLINE_TIPS} status={note}>
            <button type="button" className="btn btn-primary" onClick={retry} disabled={checking}>
              {checking ? "Checking" : "Try again"}
            </button>
          </FailSafe>
        </div>
      )}
      {back && !offline && (
        <div className="fs-toast" role="status">
          Back online
        </div>
      )}
    </>
  );
}
