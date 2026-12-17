"use client";

import { useEffect, useState } from "react";
import { getAccessToken } from "@/lib/apiAuth";

/* Says plainly when the page is not talking to the database. The local 009 admin shortcut is not a real Supabase sign-in,
   so there is no token to send to the server: doubts and tutor chats then stay on this device, and the tutor cannot use Gemini. */
export default function SyncNotice({ what }: { what: "doubts" | "tutor" }) {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    let live = true;
    getAccessToken().then((t) => live && setOffline(!t));
    return () => {
      live = false;
    };
  }, []);
  if (!offline) return null;
  return (
    <p className="notice" role="status" style={{ margin: "0.2rem 0" }}>
      {what === "doubts"
        ? "You are not signed in with your school email, so doubts are saved on this device only. Sign out and sign in with your email code to send them to your teacher."
        : "You are not signed in with your school email, so the tutor answers from the built-in sample questions, not Gemini. Sign out and sign in with your email code to use the AI."}
    </p>
  );
}
