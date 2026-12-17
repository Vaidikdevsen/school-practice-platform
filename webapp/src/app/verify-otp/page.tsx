"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getChallenge, getSession, requestOtp, verifyOtp } from "@/lib/auth";
import type { SuspensionInfo } from "@/config/suspension";
import AuthShell from "@/components/AuthShell";
import SuspendedNotice from "@/components/SuspendedNotice";

export default function VerifyOtpPage() {
  const router = useRouter();
  const [info, setInfo] = useState<ReturnType<typeof getChallenge>>(null);
  const [ready, setReady] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [suspended, setSuspended] = useState<SuspensionInfo | null>(null);

  useEffect(() => {
    const current = getChallenge();
    if (!current) {
      router.replace("/login");
      return;
    }
    setInfo(current);
    setReady(true);
  }, [router]);

  // refresh the resend countdown every second
  useEffect(() => {
    if (!ready) return;
    const id = setInterval(() => setInfo(getChallenge()), 1000);
    return () => clearInterval(id);
  }, [ready]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const result = await verifyOtp(code);
    setBusy(false);
    if (!result.ok && result.suspended) {
      setSuspended(result.suspended);
      setError("");
      return;
    }
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const session = getSession();
    router.replace(`/${session?.role ?? "student"}/dashboard`);
  }

  async function resend() {
    if (!info || busy) return;
    setBusy(true);
    const result = await requestOtp(info.email, info.regNo);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError("");
    setCode("");
    setInfo(getChallenge());
  }

  if (!ready || !info) {
    return (
      <div className="center-page" aria-busy="true">
        <div className="skeleton" style={{ width: 320, height: 220 }} />
      </div>
    );
  }

  const len = info.codeLength;

  return (
    <AuthShell title="Enter your code" onSubmit={submit}>
      {suspended && <SuspendedNotice info={suspended} />}
      <p>
        We sent a {len}-digit code to <strong>{info.email}</strong>. It works for 5 minutes. If it is not in your inbox, check spam.
      </p>

      <label className="field">
        <span className="sr-only">{len}-digit code</span>
        <input
          className="input"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={len}
          placeholder={len === 6 ? "123456" : "Code"}
          value={code}
          onChange={(e) => {
            setCode(e.target.value.replace(/\D/g, ""));
            setError("");
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "otp-error" : undefined}
          required
        />
        {error && (
          <p id="otp-error" className="error" role="alert">
            {error}
          </p>
        )}
      </label>

      <button className="auth-btn" type="submit" disabled={code.length !== len || busy}>
        {busy ? "Checking" : "Verify and continue"}
      </button>

      <div className="auth-row">
        <Link href="/login">Use a different email</Link>
        <button type="button" className="auth-link" onClick={resend} disabled={info.resendInSeconds > 0 || busy}>
          {info.resendInSeconds > 0 ? `Resend in ${info.resendInSeconds}s` : "Resend code"}
        </button>
      </div>
    </AuthShell>
  );
}
