"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/* Students now see their rank in the top bar (the up and down arrows), so the old leaderboard page sends them home. */
export default function LeaderboardPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/student/dashboard");
  }, [router]);
  return null;
}
