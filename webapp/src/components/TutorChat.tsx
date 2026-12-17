"use client";

import AiBall, { useDarkTheme } from "@/components/AiBall";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useSession } from "@/components/session";
import SyncNotice from "@/components/SyncNotice";
import { formatAnswer } from "@/lib/formatAnswer";
import { useClassLevel } from "@/lib/useClassLevel";
import {
  STUDENT_STUDY_ONLY_REPLY,
  askTutor,
  readAttachment,
  clearTutorHistory,
  loadTutorHistory,
  type TutorFlag,
  type TutorReply,
  type TutorUserRole,
} from "@/lib/tutor";
import PromptBar from "@/components/reactbits/PromptBar/PromptBar";
import { Attachment01Icon } from "@/components/reactbits/PromptBar/icons";
import AnswerFlag from "@/components/AnswerFlag";

type Msg = {
  id: string;
  from: "me" | "tutor";
  text: string;
  matched?: boolean;
  flag?: TutorFlag;
};

const MAX_KEPT = 60;
const key = (userId: string, role: TutorUserRole) => `boardprep.chat.${userId}.${role}`;
const makeId = () => `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export default function TutorChat({ embedded = false, ask = null }: { embedded?: boolean; ask?: { id: number; text: string } | null }) {
  const session = useSession();
  const dark = useDarkTheme();
  const pathname = usePathname() ?? "";
  const [classLevel] = useClassLevel();
  const searchParams = useSearchParams();

  const isAdmin = session.role === "admin" || Boolean(session.admin);
  const isAdminAssistant =
    isAdmin &&
    (pathname.startsWith("/admin") || searchParams?.get("assistant") === "admin");
  const isTeacher =
    session.role === "teacher" || (isAdmin && !pathname.startsWith("/student"));
  const effectiveRole: TutorUserRole = isAdminAssistant
    ? "admin"
    : isTeacher
    ? "teacher"
    : "student";

  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [ready, setReady] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [attached, setAttached] = useState<{ mimeType: string; data: string; name: string } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  // The prompt bar's "+" menu asks for a file; this resolves with the chosen file's name (or nothing if cancelled).
  const attachDone = useRef<((name?: string) => void) | null>(null);
  const [error, setError] = useState("");

  const logRef = useRef<HTMLDivElement>(null);
  const run = useRef(0);
  const prefilledRef = useRef(false);

  // Load chat history from localStorage first, then sync with server
  useEffect(() => {
    let cancelled = false;
    try {
      const raw =
        localStorage.getItem(key(session.userId, effectiveRole)) ??
        localStorage.getItem(`boardprep.chat.${session.userId}`);
      const list = raw ? (JSON.parse(raw) as Msg[]) : [];
      if (Array.isArray(list)) setMsgs(list);
    } catch {
      /* start empty */
    }
    setReady(true);

    const applyHistory = (h: Awaited<ReturnType<typeof loadTutorHistory>>) => {
      if (cancelled || !h) return;
      setMsgs(
        h.messages.map((m) => ({
          id: m.id,
          from: m.from,
          text: m.text,
          matched: m.matched,
          flag: m.flag,
        }))
      );
    };

    loadTutorHistory(classLevel, applyHistory, effectiveRole)
      .then(applyHistory)
      .catch(() => {});

    return () => {
      cancelled = true;
      run.current++;
    };
  }, [session.userId, classLevel, effectiveRole]);

  // Persist to local storage & auto-scroll
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(
        key(session.userId, effectiveRole),
        JSON.stringify(msgs.slice(-MAX_KEPT))
      );
    } catch {
      /* ignore */
    }
    // The conversation scrolls inside its own area, so the ball and the prompt bar never move or touch.
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, ready, session.userId, effectiveRole, thinking]);

  // Auto-prompt if query parameter is provided (e.g. from DoubtBoard)
  useEffect(() => {
    if (embedded || !ready || prefilledRef.current) return; // the small panel never reads ?q= from whatever page it sits on
    const initialQuery = searchParams?.get("q") || searchParams?.get("title");
    if (initialQuery && initialQuery.trim()) {
      prefilledRef.current = true;
      sendQuestion(initialQuery.trim());
    }
  }, [ready, searchParams]);

  // A question sent in from outside (the "Ask AI about this" chip on the small panel)
  const lastAsk = useRef(0);
  useEffect(() => {
    if (!ask || !ready || ask.id === lastAsk.current) return;
    lastAsk.current = ask.id;
    sendQuestion(ask.text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ask, ready]);

  async function pickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) {
      attachDone.current?.();
      return;
    }
    try {
      const read = await readAttachment(file);
      setAttached(read);
      setError("");
      attachDone.current?.(read.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not use that file.");
      attachDone.current?.();
    }
  }

  function chooseFile(): Promise<string | undefined> {
    return new Promise((resolve) => {
      attachDone.current = resolve;
      fileInput.current?.click();
    });
  }

  function sendQuestion(raw: string, withFile = true) {
    const question = raw.trim();
    if (!question || thinking) return;
    const file = withFile ? attached : null; // the bar's chip was removed: send the question alone
    setAttached(null);

    setMsgs((m) => [...m, { id: makeId(), from: "me", text: file ? `${question}\n[Attached: ${file.name}]` : question }]);
    setThinking(true);
    setError("");

    const currentRun = ++run.current;

    askTutor(question, classLevel, effectiveRole, file ? { mimeType: file.mimeType, data: file.data } : undefined)
      .then((reply: TutorReply) => {
        if (run.current !== currentRun) return;
        setMsgs((m) => [
          ...m,
          { id: makeId(), from: "tutor", text: reply.text, matched: reply.matched, flag: reply.flag },
        ]);
      })
      .catch((e: unknown) => {
        if (run.current !== currentRun) return;
        setError(e instanceof Error ? e.message : "The AI tutor could not answer. Please try again.");
      })
      .finally(() => {
        if (run.current === currentRun) setThinking(false);
      });
  }

  function handleClearChat() {
    setMsgs([]);
    try {
      localStorage.removeItem(key(session.userId, effectiveRole));
      localStorage.removeItem(`boardprep.chat.${session.userId}`);
    } catch {}
    clearTutorHistory().catch(() => {
      setError("Could not clear saved chat history on the server.");
    });
  }

  const empty = ready && msgs.length === 0 && !thinking && !error;
  const name = isAdminAssistant ? "Admin AI Assistant" : isTeacher ? "AI Assistant" : "AI Tutor";

  return (
    <div className={`ai-panel ai-page ${embedded ? "embedded" : ""} ${empty ? "is-empty" : "has-msgs"}`}>
      <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp,application/pdf" onChange={pickFile} hidden />

      {/* The crystal ball: big in the middle while the chat is empty, smaller once the conversation starts */}
      <div className="ai-stage" aria-hidden="true">
        <AiBall compact={!empty} />
      </div>
      <SyncNotice what="tutor" />

      {/* The conversation: open on the page, your messages on the right and the tutor's on the left */}
      <div className="ai-log" ref={logRef} role="log" aria-live="polite" aria-label={`${name} conversation`}>
        {msgs.map((m) => {
          const isUser = m.from === "me";
          return (
            <div key={m.id} className={`ai-msg ${isUser ? "me" : "tutor"}`}>
              <span className="sr-only">{isUser ? "You: " : `${name}: `}</span>
              {!isUser && <AnswerFlag flag={m.flag} />}
              <div className="ai-msg-text">{isUser ? m.text : formatAnswer(m.text)}</div>
              {!isUser && !isTeacher && m.matched === false && m.text !== STUDENT_STUDY_ONLY_REPLY && (
                <div className="ai-msg-link">
                  <Link href="/student/doubts">Post as a doubt for a teacher →</Link>
                </div>
              )}
            </div>
          );
        })}
        {thinking && (
          <div className="ai-msg tutor thinking" role="status">
            <div className="ai-msg-text">Thinking…</div>
          </div>
        )}
        {error && (
          <div className="ai-msg tutor error" role="alert">
            <div className="ai-msg-text">{error}</div>
          </div>
        )}
      </div>

      {/* Prompt bar, black, at the bottom of the screen */}
      <div className="ai-dock">
        {msgs.length > 0 && (
          <button type="button" className="ai-clear" onClick={handleClearChat} disabled={thinking}>
            Clear chat
          </button>
        )}
        <PromptBar
          placeholder={
            isTeacher
              ? isAdminAssistant
                ? "Ask about teacher tools or admin-panel guidance..."
                : "Ask anything, or ask how to use the website..."
              : "Ask anything (try /steps or /explain)..."
          }
          sources={[{ key: "files", name: "Photo or PDF", description: "Up to 4 MB", icon: Attachment01Icon, attach: true }]}
          commands={[
            { key: "steps", name: "/steps", description: "Step-by-step solution with formulas" },
            { key: "explain", name: "/explain", description: "Intuitive concept walkthrough" },
          ]}
          models={[]}
          efforts={[]}
          busy={thinking}
          onAttach={chooseFile}
          onSend={(text, detail) => sendQuestion(text, detail.attachments.length > 0)}
          onStop={() => {
            run.current++;
            setThinking(false);
          }}
          width={760}
          background={dark ? "#0b0907" : "#fff6ef"}
          color={dark ? "#f5f5f5" : "#2a1208"}
          menuBackground={dark ? "#0b0907" : "#ffffff"}
          sparkColor={dark ? "#ff7d42" : "#ea5a15"}
          sparkBoost={3}
          squash={0.4}
          tilt={14}
          pressScale={0.9}
          morphDuration={280}
          maxRows={8}
          className="tutor-bar"
        />
      </div>
    </div>
  );
}
