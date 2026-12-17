"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSession, refreshSession, requestOtp, takeSuspendedNotice } from "@/lib/auth";
import type { SuspensionInfo } from "@/config/suspension";
import AuthShell from "@/components/AuthShell";
import SuspendedNotice from "@/components/SuspendedNotice";
import ShinyButton from "@/components/ui/shiny-button";
import { useDarkTheme } from "@/components/AiBall";

export default function LoginForm() {
  const dark = useDarkTheme();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [regNo, setRegNo] = useState("");
  const [error, setError] = useState<{ field?: "email" | "regNo"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [suspended, setSuspended] = useState<SuspensionInfo | null>(null);

  // Sent back here because the account was suspended while signed in? Show why.
  useEffect(() => {
    const notice = takeSuspendedNotice();
    if (notice) setSuspended(notice); // never overwrite with null: React runs this effect twice in development
  }, []);

  // Already signed in on this device (and inside the 3 day window)? Skip the sign-in screen.
  useEffect(() => {
    let alive = true;
    void refreshSession().then((s) => {
      if (!alive) return;
      if (s) router.replace(s.role === "admin" ? "/admin" : `/${s.role}/dashboard`);
      else setSuspended((now) => now ?? takeSuspendedNotice()); // the check may have just signed a suspended account out
    });
    return () => {
      alive = false;
    };
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const result = await requestOtp(email, regNo);
    setBusy(false);
    if (!result.ok && result.suspended) {
      setSuspended(result.suspended);
      setError(null);
      return;
    }
    if (!result.ok) {
      setError({ field: result.field, text: result.error });
      return;
    }
    if (result.direct) {
      router.replace(`/${getSession()?.role ?? "student"}/dashboard`);
      return;
    }
    router.push("/verify-otp");
  }

  const emailError = error && error.field !== "regNo" ? error.text : "";
  const regNoError = error?.field === "regNo" ? error.text : "";

  return (
    <AuthShell title="Sign in" onSubmit={submit}>
      {suspended && <SuspendedNotice info={suspended} />}
      <p>We email you a 6-digit code. No password to remember.</p>

      <label className="field">
        <span className="sr-only">Email address</span>
        <input
          className="input"
          type="text"
          inputMode="email"
          autoComplete="email"
          placeholder="Email, like name@school.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError(null);
            setSuspended(null);
          }}
          aria-invalid={emailError ? true : undefined}
          aria-describedby={emailError ? "email-error" : undefined}
        />
        {emailError && (
          <p id="email-error" className="error" role="alert">
            {emailError}
          </p>
        )}
      </label>

      <label className="field">
        <span className="sr-only">School registration number / Employee ID</span>
        <input
          className="input"
          type="text"
          autoComplete="off"
          placeholder="Reg. no. / Emp. ID"
          value={regNo}
          onChange={(e) => {
            setRegNo(e.target.value);
            setError(null);
          }}
          aria-invalid={regNoError ? true : undefined}
          aria-describedby={regNoError ? "regno-error" : undefined}
        />
        {regNoError && (
          <p id="regno-error" className="error" role="alert">
            {regNoError}
          </p>
        )}
      </label>

      <ShinyButton
        type="submit"
        className="auth-shiny"
        label={busy ? "Checking" : "Send code"}
        disabled={busy}
        cornerRadius={14}
        fillColor={dark ? "#000000" : "#ffffff"}
        labelColor={dark ? "#ffffff" : "#1a0a05"}
      />

      <div className="auth-foot">
        <p>
          <Link href="/terms">Terms of Service</Link> and <Link href="/privacy">Privacy Policy</Link>
        </p>
      </div>
    </AuthShell>
  );
}
