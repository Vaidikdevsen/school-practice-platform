"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/Icon";
import CardDoodle from "@/components/CardDoodle";
import { useSession } from "@/components/session";
import { apiCall, getAccessToken } from "@/lib/apiAuth";
import { readAttachment } from "@/lib/tutor";
import { useClassChoice, useTeacherSubject } from "@/components/teacher/teacher";
import { subjects as allSubjects } from "@/data/contentMeta";
import {
  createMock,
  deleteMock,
  fetchMocks,
  getInitialMocks,
  MAX_MCQ_OPTIONS,
  MAX_MOCK_DURATION_MINUTES,
  MAX_MOCK_QUESTIONS,
  MIN_MCQ_OPTIONS,
  MIN_MOCK_DURATION_MINUTES,
  MIN_MOCK_QUESTIONS,
} from "@/lib/mocks";
import type { Test } from "@/lib/types";

type DraftQuestion = {
  uid: string;
  type: "mcq" | "short-answer";
  text: string;
  marks: number;
  chapterId: string;
  options: string[];
  correctOptionIndex: number;
  sampleAnswer: string;
  explanation: string;
};

function makeDraftQuestion(
  type: "mcq" | "short-answer" = "mcq",
  chapterId: string = ""
): DraftQuestion {
  return {
    uid: `dq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    text: "",
    marks: type === "mcq" ? 1 : 2,
    chapterId,
    options: ["", "", "", ""],
    correctOptionIndex: 0,
    sampleAnswer: "",
    explanation: "",
  };
}

export default function MockUploadPage() {
  const session = useSession();
  const { sel } = useClassChoice();
  const teacherSubject = useTeacherSubject();
  const pathname = usePathname() ?? "";
  const basePrefix = "/teacher";

  // Class level: strictly Class 10 or Class 12 (no section option — given to all students of the class)
  const [classLevel, setClassLevel] = useState<10 | 12>(() =>
    sel.startsWith("12") ? 12 : 10
  );

  const classSubjects = useMemo(
    () => allSubjects.filter((s) => s.classLevel === classLevel),
    [classLevel]
  );

  const defaultSubjectForClass = useMemo(() => {
    const teacherSubj = teacherSubject.toLowerCase();
    const matched = classSubjects.find(
      (s) =>
        s.name.toLowerCase().includes(teacherSubj) ||
        teacherSubj.includes(s.name.toLowerCase())
    );
    return matched ?? classSubjects[0];
  }, [classSubjects, teacherSubject]);

  const [subjectId, setSubjectId] = useState<string>(
    () => defaultSubjectForClass?.id ?? "maths-10"
  );

  const currentSubject = useMemo(
    () => classSubjects.find((s) => s.id === subjectId) ?? classSubjects[0],
    [classSubjects, subjectId]
  );

  const [chapterId, setChapterId] = useState<string>(
    () => currentSubject?.chapters?.[0]?.id ?? "linear-equations"
  );

  // Sync subject and chapter when classLevel changes
  useEffect(() => {
    const validSubj = classSubjects.find((s) => s.id === subjectId);
    const nextSubj = validSubj ?? defaultSubjectForClass ?? classSubjects[0];
    if (nextSubj && nextSubj.id !== subjectId) {
      setSubjectId(nextSubj.id);
      const nextChap = nextSubj.chapters?.[0]?.id ?? "";
      setChapterId(nextChap);
    }
  }, [classLevel, classSubjects, defaultSubjectForClass, subjectId]);

  useEffect(() => {
    if (currentSubject) {
      const hasChap = currentSubject.chapters.some((c) => c.id === chapterId);
      if (!hasChap && currentSubject.chapters[0]) {
        setChapterId(currentSubject.chapters[0].id);
      }
    }
  }, [currentSubject, chapterId]);

  const [title, setTitle] = useState("");
  const [durationMinutes, setDurationMinutes] = useState<number>(15);
  const [questions, setQuestions] = useState<DraftQuestion[]>(() => [
    makeDraftQuestion("mcq", "linear-equations"),
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [lastCreatedTest, setLastCreatedTest] = useState<Test | null>(null);

  const [uploadedMocks, setUploadedMocks] = useState<Test[]>(() =>
    getInitialMocks({ type: "mock" })
  );
  const [deleteCandidate, setDeleteCandidate] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadMocks = async () => {
    setUploadedMocks(getInitialMocks({ type: "mock" }));
    try {
      const { tests } = await fetchMocks({ type: "mock" }, (synced) => {
        if (synced.tests && synced.tests.length > 0) {
          setUploadedMocks(synced.tests);
        }
      });
      if (tests && tests.length > 0) {
        setUploadedMocks(tests);
      }
    } catch {
      // Initial mocks are already displayed
    }
  };

  useEffect(() => {
    void loadMocks();
  }, []);

  // AI drafting: the teacher uploads photos or a PDF, the AI writes DRAFT questions, the teacher edits and publishes as usual.
  const aiInput = useRef<HTMLInputElement>(null);
  const [aiFiles, setAiFiles] = useState<{ mimeType: string; data: string; name: string }[]>([]);
  const [aiKind, setAiKind] = useState<"mixed" | "mcq" | "subjective">("mixed");
  const [aiCount, setAiCount] = useState(10);
  const [aiNotes, setAiNotes] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiMsg, setAiMsg] = useState<string | null>(null);

  async function pickAiFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []).slice(0, 3);
    e.target.value = "";
    if (picked.length === 0) return;
    try {
      setAiFiles(await Promise.all(picked.map(readAttachment)));
      setAiMsg(null);
    } catch (err) {
      setAiMsg(err instanceof Error ? err.message : "Could not use that file.");
    }
  }

  async function draftWithAi() {
    if (aiBusy || aiFiles.length === 0) return;
    setAiBusy(true);
    setAiMsg(null);
    try {
      const token = await getAccessToken();
      const res = await apiCall<{ questions: Omit<DraftQuestion, "uid" | "chapterId">[] }>("/api/ai/draft-questions", token, {
        method: "POST",
        body: {
          classLevel,
          subject: currentSubject?.name ?? teacherSubject,
          kind: aiKind,
          count: aiCount,
          notes: aiNotes,
          files: aiFiles.map(({ mimeType, data }) => ({ mimeType, data })),
        },
        timeoutMs: 90_000,
      });
      const drafted = (res?.questions ?? []).map((q) => {
        const base = makeDraftQuestion(q.type, chapterId);
        const options = q.type === "mcq" ? q.options.slice(0, MAX_MCQ_OPTIONS) : base.options;
        return {
          ...base,
          text: q.text,
          marks: q.marks,
          options,
          correctOptionIndex: Math.min(q.correctOptionIndex, options.length - 1),
          sampleAnswer: q.sampleAnswer,
          explanation: q.explanation,
        };
      });
      if (drafted.length === 0) {
        setAiMsg("The AI did not return any questions. Try a clearer photo.");
        return;
      }
      setQuestions((prev) => {
        const blank = prev.length === 1 && !prev[0].text.trim();
        return [...(blank ? [] : prev), ...drafted].slice(0, MAX_MOCK_QUESTIONS);
      });
      setAiFiles([]);
      setAiMsg(`Added ${drafted.length} draft question${drafted.length === 1 ? "" : "s"} below. Read each one and fix anything wrong before you publish.`);
    } catch (err) {
      setAiMsg(err instanceof Error ? err.message : "The AI could not draft questions right now.");
    } finally {
      setAiBusy(false);
    }
  }

  const totalMarks = questions.reduce((sum, q) => sum + (Number(q.marks) || 1), 0);
  const mcqCount = questions.filter((q) => q.type === "mcq").length;
  const subjectiveCount = questions.filter((q) => q.type === "short-answer").length;

  function updateQuestion(idx: number, patch: Partial<DraftQuestion>) {
    setQuestions((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, ...patch } : q))
    );
  }

  function addQuestion(type: "mcq" | "short-answer" = "mcq") {
    if (questions.length >= MAX_MOCK_QUESTIONS) return;
    setQuestions((prev) => [...prev, makeDraftQuestion(type, chapterId)]);
    setError(null);
  }

  function removeQuestion(idx: number) {
    if (questions.length <= MIN_MOCK_QUESTIONS) return;
    setQuestions((prev) => prev.filter((_, i) => i !== idx));
    setError(null);
  }

  function addOption(qIdx: number) {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx || q.options.length >= MAX_MCQ_OPTIONS) return q;
        return { ...q, options: [...q.options, ""] };
      })
    );
  }

  function removeOption(qIdx: number, optIdx: number) {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx || q.options.length <= MIN_MCQ_OPTIONS) return q;
        const nextOptions = q.options.filter((_, oi) => oi !== optIdx);
        let nextCorrect = q.correctOptionIndex;
        if (nextCorrect >= nextOptions.length) {
          nextCorrect = nextOptions.length - 1;
        } else if (nextCorrect > optIdx) {
          nextCorrect = nextCorrect - 1;
        }
        return {
          ...q,
          options: nextOptions,
          correctOptionIndex: Math.max(0, nextCorrect),
        };
      })
    );
  }

  function updateOptionText(qIdx: number, optIdx: number, val: string) {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const nextOptions = q.options.map((o, oi) => (oi === optIdx ? val : o));
        return { ...q, options: nextOptions };
      })
    );
  }

  function handleDurationChange(raw: number) {
    if (Number.isNaN(raw)) return;
    const clamped = Math.min(
      MAX_MOCK_DURATION_MINUTES,
      Math.max(MIN_MOCK_DURATION_MINUTES, Math.round(raw))
    );
    setDurationMinutes(clamped);
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 2) {
      setError("Please enter a title for the mock test.");
      return;
    }

    if (
      durationMinutes < MIN_MOCK_DURATION_MINUTES ||
      durationMinutes > MAX_MOCK_DURATION_MINUTES
    ) {
      setError(
        `Time allowed must be between ${MIN_MOCK_DURATION_MINUTES} and ${MAX_MOCK_DURATION_MINUTES} minutes.`
      );
      return;
    }

    if (
      questions.length < MIN_MOCK_QUESTIONS ||
      questions.length > MAX_MOCK_QUESTIONS
    ) {
      setError(
        `You can include between ${MIN_MOCK_QUESTIONS} and ${MAX_MOCK_QUESTIONS} questions.`
      );
      return;
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const num = i + 1;
      if (!q.text.trim()) {
        setError(`Question ${num}: Please enter the question text.`);
        return;
      }
      if (q.type === "mcq") {
        if (
          q.options.length < MIN_MCQ_OPTIONS ||
          q.options.length > MAX_MCQ_OPTIONS
        ) {
          setError(
            `Question ${num} (MCQ): Must have between ${MIN_MCQ_OPTIONS} and ${MAX_MCQ_OPTIONS} options.`
          );
          return;
        }
        if (q.options.some((o) => !o.trim())) {
          setError(`Question ${num} (MCQ): Please fill in all ${q.options.length} options.`);
          return;
        }
        if (
          q.correctOptionIndex < 0 ||
          q.correctOptionIndex >= q.options.length
        ) {
          setError(`Question ${num} (MCQ): Please select the correct option.`);
          return;
        }
      } else {
        if (!q.sampleAnswer.trim()) {
          setError(
            `Question ${num} (Subjective): Please type the correct answer so AI can evaluate student responses.`
          );
          return;
        }
      }
    }

    setSubmitting(true);
    try {
      const created = await createMock({
        title: trimmedTitle,
        classLevel,
        subjectId: currentSubject?.id ?? subjectId,
        chapterId,
        durationMinutes,
        questions: questions.map((q) => ({
          type: q.type,
          text: q.text.trim(),
          marks: Math.max(1, Math.min(20, Number(q.marks) || (q.type === "mcq" ? 1 : 2))),
          chapterId: q.chapterId || chapterId,
          options: q.type === "mcq" ? q.options.map((o) => o.trim()) : [],
          correctOptionIndex: q.type === "mcq" ? q.correctOptionIndex : undefined,
          sampleAnswer: q.type === "short-answer" ? q.sampleAnswer.trim() : undefined,
          explanation: q.explanation.trim() || undefined,
        })),
      });

      setLastCreatedTest(created);
      setSuccessMsg(
        `Mock test "${created.title}" published for all students of Class ${created.classLevel} (${created.questionIds.length} questions, ${created.durationMinutes} mins)!`
      );
      setTitle("");
      setQuestions([makeDraftQuestion("mcq", chapterId)]);
      await loadMocks();
    } catch (err: any) {
      setError(err?.message || "Could not upload mock test. Please check your inputs.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteMock(testId: string) {
    await deleteMock(testId);
    setUploadedMocks((prev) => prev.filter((t) => t.id !== testId));
    if (lastCreatedTest?.id === testId) {
      setLastCreatedTest(null);
    }
  }

  const classMocks = uploadedMocks.filter((t) => t.classLevel === classLevel);

  return (
    <div className="tch-sub-stack">
      {/* Switcher Bar between Mock Upload and Revision Sheet Upload */}
      <div className="row" style={{ gap: "0.5rem", marginBottom: "0.25rem", flexWrap: "wrap" }}>
        <span
          className="tch-chip"
          aria-pressed="true"
          style={{ cursor: "default", pointerEvents: "none" }}
        >
          <Icon name="upload" size={16} />
          <span>Mock Test Upload</span>
        </span>
        <Link
          href={`${basePrefix}/revision`}
          className="tch-chip"
          aria-pressed="false"
        >
          <Icon name="revision" size={16} />
          <span>Switch to Revision Sheet Upload →</span>
        </Link>
      </div>

      {/* Upload Mock Test for Students */}
      <section className="card tinted a-blue has-doodle tch-block">
        <CardDoodle name="clip" />
        <div className="tch-block-head">
          <span className="offer-ico">
            <Icon name="upload" size={22} />
          </span>
          <div>
            <h2>Upload Mock Test for Students</h2>
            <p className="muted tch-lead">
              Create a timed mock paper with MCQ and AI-evaluated subjective questions for{" "}
              <strong>all students of Class {classLevel}</strong> (no section filter).
            </p>
          </div>
        </div>

        <form onSubmit={handlePublish} className="stack" style={{ gap: "1.1rem" }}>
          {/* 1. Class Selection (No Section Option) */}
          <div className="tch-slot">
            <label className="tch-label" style={{ marginTop: 0 }}>
              1. Select Class (Assigned to all students of the class — no section option)
            </label>
            <div
              className="row"
              role="radiogroup"
              aria-label="Target Class"
              style={{ gap: "0.65rem", flexWrap: "wrap", marginTop: "0.4rem" }}
            >
              {([10, 12] as const).map((cls) => (
                <button
                  key={cls}
                  type="button"
                  className="tch-chip"
                  aria-pressed={classLevel === cls}
                  onClick={() => setClassLevel(cls)}
                >
                  <span>Class {cls}</span>
                  <small className="tch-chip-count">All students</small>
                </button>
              ))}
            </div>
            <small className="muted" style={{ display: "block", marginTop: "0.45rem" }}>
              Every student in Class {classLevel} across all sections will receive this mock test.
            </small>
          </div>

          {/* 2. Subject, Chapter, Title, and Time (Max 30 mins) */}
          <div className="tch-slot">
            <label className="tch-label" style={{ marginTop: 0 }}>
              2. Mock Test Details &amp; Time Limit (Max {MAX_MOCK_DURATION_MINUTES} mins)
            </label>

            <div className="tch-up" style={{ marginTop: "0.4rem" }}>
              <div>
                <label className="tch-label" htmlFor="mock-subject">
                  Subject
                </label>
                <select
                  id="mock-subject"
                  className="tch-input"
                  value={currentSubject?.id ?? subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                >
                  {classSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} (Class {s.classLevel})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="tch-label" htmlFor="mock-chapter">
                  Primary Chapter / Topic
                </label>
                <select
                  id="mock-chapter"
                  className="tch-input"
                  value={chapterId}
                  onChange={(e) => setChapterId(e.target.value)}
                >
                  {(currentSubject?.chapters ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="tch-up" style={{ marginTop: "0.5rem" }}>
              <div>
                <label className="tch-label" htmlFor="mock-title">
                  Mock Test Title
                </label>
                <input
                  id="mock-title"
                  type="text"
                  className="tch-input"
                  maxLength={120}
                  placeholder={`e.g., Class ${classLevel} ${currentSubject?.name ?? "Maths"} Mock Test`}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div>
                <label className="tch-label" htmlFor="mock-duration">
                  Time Allowed: <strong>{durationMinutes} mins</strong> (Min {MIN_MOCK_DURATION_MINUTES}, Max {MAX_MOCK_DURATION_MINUTES} mins)
                </label>
                <div style={{ display: "flex", gap: "0.65rem", alignItems: "center", flexWrap: "wrap", width: "100%" }}>
                  <input
                    id="mock-duration-slider"
                    type="range"
                    className="tch-range"
                    style={{ flex: "1 1 140px", minWidth: "120px" }}
                    min={MIN_MOCK_DURATION_MINUTES}
                    max={MAX_MOCK_DURATION_MINUTES}
                    value={durationMinutes}
                    onChange={(e) => handleDurationChange(Number(e.target.value))}
                  />
                  <input
                    id="mock-duration"
                    type="number"
                    className="tch-input"
                    style={{ width: "80px", textAlign: "center", flex: "none" }}
                    min={MIN_MOCK_DURATION_MINUTES}
                    max={MAX_MOCK_DURATION_MINUTES}
                    value={durationMinutes}
                    onChange={(e) => handleDurationChange(Number(e.target.value))}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 3. Questions Builder (1 to 15 Questions Max) */}
          <div className="stack" style={{ gap: "0.85rem" }}>
            <div className="tch-item-top" style={{ padding: "0 0.2rem" }}>
              <div>
                <strong style={{ fontSize: "1.05rem" }}>
                  3. Questions ({questions.length} of {MAX_MOCK_QUESTIONS} max)
                </strong>
                <p className="muted" style={{ margin: "0.15rem 0 0", fontSize: "0.86rem" }}>
                  Add MCQ (2–4 options) or Subjective questions (with reference answer for AI evaluation).
                </p>
              </div>
              <div className="row" style={{ gap: "0.45rem", flexWrap: "wrap" }}>
                <span className="tch-tag ok">
                  {questions.length}/{MAX_MOCK_QUESTIONS} Questions
                </span>
                <span className="tch-tag mid">{totalMarks} Marks Total</span>
                <span className="tch-tag low">
                  {mcqCount} MCQ · {subjectiveCount} Subjective
                </span>
              </div>
            </div>

            {questions.map((q, qIdx) => {
              const isMcq = q.type === "mcq";
              const ready = isMcq
                ? Boolean(
                    q.text.trim() &&
                      q.options.length >= MIN_MCQ_OPTIONS &&
                      q.options.length <= MAX_MCQ_OPTIONS &&
                      q.options.every((o) => o.trim().length > 0)
                  )
                : Boolean(q.text.trim() && q.sampleAnswer.trim());

              return (
                <fieldset
                  key={q.uid}
                  className={`tch-slot ${ready ? "ready" : ""}`}
                  style={{ position: "relative" }}
                >
                  <legend>
                    <span>Question {qIdx + 1}</span>
                    <span className={`tch-tag ${isMcq ? "low" : "ok"}`}>
                      {isMcq ? "MCQ" : "Subjective · AI Graded"}
                    </span>
                    {ready && <span className="tch-tag ok">Ready</span>}
                  </legend>

                  <div
                    className="tch-item-top"
                    style={{ marginBottom: "0.65rem", gap: "0.65rem", flexWrap: "wrap" }}
                  >
                    {/* Question Type Selector: MCQ vs Subjective */}
                    <div className="row" style={{ gap: "0.45rem", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className={`btn ${isMcq ? "btn-primary" : "btn-ghost"}`}
                        style={{ minHeight: "36px", padding: "0.25rem 0.8rem" }}
                        onClick={() =>
                          updateQuestion(qIdx, {
                            type: "mcq",
                            marks: q.marks === 2 ? 1 : q.marks,
                          })
                        }
                      >
                        MCQ
                      </button>
                      <button
                        type="button"
                        className={`btn ${!isMcq ? "btn-primary" : "btn-ghost"}`}
                        style={{ minHeight: "36px", padding: "0.25rem 0.8rem" }}
                        onClick={() =>
                          updateQuestion(qIdx, {
                            type: "short-answer",
                            marks: q.marks === 1 ? 2 : q.marks,
                          })
                        }
                      >
                        Subjective
                      </button>
                    </div>

                    {/* Marks & Remove Question */}
                    <div className="row" style={{ gap: "0.55rem", alignItems: "center" }}>
                      <label
                        className="muted"
                        htmlFor={`q-marks-${q.uid}`}
                        style={{ fontSize: "0.85rem", fontWeight: 600 }}
                      >
                        Marks:
                      </label>
                      <input
                        id={`q-marks-${q.uid}`}
                        type="number"
                        className="tch-input"
                        style={{ width: "68px", padding: "0.35rem 0.5rem", textAlign: "center" }}
                        min={1}
                        max={20}
                        value={q.marks}
                        onChange={(e) =>
                          updateQuestion(qIdx, {
                            marks: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                          })
                        }
                      />

                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{
                          minHeight: "36px",
                          padding: "0.25rem 0.7rem",
                          color: questions.length > MIN_MOCK_QUESTIONS ? "var(--copper)" : undefined,
                        }}
                        disabled={questions.length <= MIN_MOCK_QUESTIONS}
                        onClick={() => removeQuestion(qIdx)}
                        title={
                          questions.length <= MIN_MOCK_QUESTIONS
                            ? "At least 1 question is required"
                            : "Remove this question"
                        }
                      >
                        Remove question
                      </button>
                    </div>
                  </div>

                  {/* Question Text */}
                  <label className="tch-label" htmlFor={`q-text-${q.uid}`}>
                    Question {qIdx + 1}
                  </label>
                  <textarea
                    id={`q-text-${q.uid}`}
                    className="tch-input"
                    rows={2}
                    placeholder={
                      isMcq
                        ? "Type the multiple-choice question here..."
                        : "Type the subjective question here..."
                    }
                    value={q.text}
                    onChange={(e) => updateQuestion(qIdx, { text: e.target.value })}
                  />

                  {/* MCQ Options Builder (Min 2, Max 4) */}
                  {isMcq ? (
                    <div style={{ marginTop: "0.65rem" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem", flexWrap: "wrap", gap: "0.4rem", width: "100%" }}>
                        <span className="tch-label" style={{ margin: 0, flex: "1 1 200px" }}>
                          Options ({q.options.length} of {MAX_MCQ_OPTIONS} · min {MIN_MCQ_OPTIONS}, max{" "}
                          {MAX_MCQ_OPTIONS}) — Select radio button for correct answer
                        </span>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ minHeight: "32px", padding: "0.2rem 0.75rem", fontSize: "0.82rem", whiteSpace: "nowrap", flex: "none" }}
                          disabled={q.options.length >= MAX_MCQ_OPTIONS}
                          onClick={() => addOption(qIdx)}
                        >
                          {q.options.length >= MAX_MCQ_OPTIONS
                            ? `Max ${MAX_MCQ_OPTIONS} options`
                            : "+ Add option"}
                        </button>
                      </div>

                      <div className="stack" style={{ gap: "0.65rem" }}>
                        {q.options.map((opt, optIdx) => {
                          const letter = String.fromCharCode(65 + optIdx);
                          const isCorrect = q.correctOptionIndex === optIdx;
                          return (
                            <div
                              key={optIdx}
                              className="tch-mcq-opt-row"
                              style={{
                                display: "flex",
                                flexDirection: "column",
                                gap: "0.5rem",
                                padding: "0.85rem",
                                borderRadius: "12px",
                                border: "1px solid var(--line)",
                                background: "color-mix(in srgb, var(--surface) 65%, transparent)",
                                width: "100%",
                                boxSizing: "border-box",
                              }}
                            >
                              {/* LINE 1: Option selector & remove button */}
                              <div
                                className="tch-mcq-opt-header"
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                                  gap: "0.5rem",
                                  width: "100%",
                                }}
                              >
                                <label
                                  className="tch-mcq-opt-label"
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "0.45rem",
                                    cursor: "pointer",
                                    userSelect: "none",
                                    fontWeight: 700,
                                    fontSize: "0.95rem",
                                    color: isCorrect ? "var(--emerald)" : "var(--ink)",
                                  }}
                                >
                                  <input
                                    type="radio"
                                    name={`correct-${q.uid}`}
                                    checked={isCorrect}
                                    onChange={() =>
                                      updateQuestion(qIdx, { correctOptionIndex: optIdx })
                                    }
                                    style={{ width: "18px", height: "18px", accentColor: "var(--yellow)", cursor: "pointer" }}
                                  />
                                  <span>Option {letter}</span>
                                  {isCorrect && (
                                    <span className="tch-tag ok" style={{ fontSize: "0.7rem", padding: "1px 7px", marginLeft: "0.2rem" }}>
                                      Correct Answer
                                    </span>
                                  )}
                                </label>

                                <button
                                  type="button"
                                  className="btn btn-ghost tch-mcq-opt-remove"
                                  style={{
                                    minHeight: "32px",
                                    padding: "0.2rem 0.65rem",
                                    fontSize: "0.82rem",
                                    color: "var(--copper)",
                                  }}
                                  disabled={q.options.length <= MIN_MCQ_OPTIONS}
                                  onClick={() => removeOption(qIdx, optIdx)}
                                  title={
                                    q.options.length <= MIN_MCQ_OPTIONS
                                      ? `Minimum ${MIN_MCQ_OPTIONS} options required`
                                      : `Remove Option ${letter}`
                                  }
                                >
                                  Remove
                                </button>
                              </div>

                              {/* LINE 2: FULL-WIDTH TEXT INPUT (THE PLACEHOLDER ON THE NEXT LINE) */}
                              <div style={{ width: "100%", marginTop: "0.25rem" }}>
                                <label
                                  htmlFor={`opt-input-${q.uid}-${optIdx}`}
                                  style={{
                                    display: "block",
                                    fontSize: "0.78rem",
                                    fontWeight: 700,
                                    color: "var(--ink-muted)",
                                    marginBottom: "0.3rem",
                                  }}
                                >
                                  Option {letter} Text / Answer:
                                </label>
                                <input
                                  id={`opt-input-${q.uid}-${optIdx}`}
                                  type="text"
                                  className="tch-input tch-mcq-opt-input"
                                  style={{
                                    width: "100%",
                                    display: "block",
                                    boxSizing: "border-box",
                                    padding: "0.65rem 0.85rem",
                                    fontSize: "0.95rem",
                                    borderRadius: "10px",
                                  }}
                                  placeholder={`Type Option ${letter}${isCorrect ? " (Correct Answer)" : ""} text here...`}
                                  value={opt}
                                  onChange={(e) =>
                                    updateOptionText(qIdx, optIdx, e.target.value)
                                  }
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    /* Subjective Answer Input for AI Evaluation */
                    <div style={{ marginTop: "0.65rem" }}>
                      <label className="tch-label" htmlFor={`q-ans-${q.uid}`}>
                        Teacher&apos;s Answer (Reference Answer for AI Grading)
                      </label>
                      <textarea
                        id={`q-ans-${q.uid}`}
                        className="tch-input"
                        rows={3}
                        placeholder="Type the complete model answer here. When students submit their subjective answer, the AI will compare their response against your answer and award marks (0 to full marks) based on how much they got right."
                        value={q.sampleAnswer}
                        onChange={(e) =>
                          updateQuestion(qIdx, { sampleAnswer: e.target.value })
                        }
                      />
                      <small className="muted" style={{ display: "block", marginTop: "0.3rem" }}>
                        AI Evaluation: Student responses are analyzed for conceptual accuracy against your answer above and awarded proportional marks out of {q.marks}.
                      </small>
                    </div>
                  )}
                </fieldset>
              );
            })}

            {/* AI drafting from a photo or PDF */}
            <section className="tch-item" aria-label="Create questions with AI" style={{ flexDirection: "column", alignItems: "stretch", gap: "0.7rem" }}>
              <div>
                <strong>Create questions with AI from a photo or PDF</strong>
                <small>
                  Upload up to 3 photos or PDFs (4 MB each). The AI writes draft questions into the list below. Nothing is published
                  until you check them and press Publish.
                </small>
              </div>
              <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap", alignItems: "center" }}>
                <input ref={aiInput} type="file" multiple hidden accept="image/png,image/jpeg,image/webp,application/pdf" onChange={pickAiFiles} />
                <button type="button" className="btn btn-ghost" disabled={aiBusy} onClick={() => aiInput.current?.click()}>
                  Choose photos or PDF
                </button>
                {aiFiles.map((f) => (
                  <span className="chip" key={f.name}>{f.name}</span>
                ))}
              </div>
              <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap" }}>
                <select className="tch-input" aria-label="Question type" value={aiKind} onChange={(e) => setAiKind(e.target.value as typeof aiKind)}>
                  <option value="mixed">MCQ and subjective</option>
                  <option value="mcq">MCQ only</option>
                  <option value="subjective">Subjective only</option>
                </select>
                <input
                  className="tch-input"
                  type="number"
                  min={1}
                  max={20}
                  aria-label="How many questions"
                  value={aiCount}
                  onChange={(e) => setAiCount(Math.min(20, Math.max(1, Number(e.target.value) || 1)))}
                  style={{ maxWidth: "6rem" }}
                />
                <input
                  className="tch-input"
                  aria-label="Notes for the AI"
                  placeholder="Optional notes, e.g. only chapter 3"
                  maxLength={500}
                  value={aiNotes}
                  onChange={(e) => setAiNotes(e.target.value)}
                  style={{ flex: "1 1 14rem" }}
                />
                <button type="button" className="btn" disabled={aiBusy || aiFiles.length === 0} onClick={draftWithAi}>
                  {aiBusy ? "Reading the file..." : "Draft with AI"}
                </button>
              </div>
              {aiMsg && <p role="status" className="muted" style={{ margin: 0 }}>{aiMsg}</p>}
            </section>

            {/* Add Question Bar (Max 15) */}
            <div
              className="tch-item"
              style={{
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "0.75rem",
              }}
            >
              <div>
                <strong>
                  {questions.length >= MAX_MOCK_QUESTIONS
                    ? `Maximum limit of ${MAX_MOCK_QUESTIONS} questions reached`
                    : `Add another question (${questions.length} of ${MAX_MOCK_QUESTIONS} used)`}
                </strong>
                <small>
                  You can mix MCQ (2–4 options) and Subjective questions in the same mock test.
                </small>
              </div>
              <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap", width: "100%" }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ flex: "1 1 150px", minHeight: "42px", textAlign: "center", justifyContent: "center" }}
                  disabled={questions.length >= MAX_MOCK_QUESTIONS}
                  onClick={() => addQuestion("mcq")}
                >
                  + Add MCQ Question
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ flex: "1 1 150px", minHeight: "42px", textAlign: "center", justifyContent: "center" }}
                  disabled={questions.length >= MAX_MOCK_QUESTIONS}
                  onClick={() => addQuestion("short-answer")}
                >
                  + Add Subjective Question
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div
              className="card"
              role="alert"
              style={{
                borderColor: "var(--copper)",
                background: "rgba(239, 68, 68, 0.08)",
                padding: "0.85rem 1rem",
              }}
            >
              <strong style={{ color: "var(--copper)" }}>{error}</strong>
            </div>
          )}

          {successMsg && (
            <div className="tch-answer" role="status">
              <strong>{successMsg}</strong>

            </div>
          )}

          <div className="row-between" style={{ flexWrap: "wrap", gap: "0.75rem" }}>
            <span className="muted" style={{ fontSize: "0.9rem" }}>
              Target: <strong>All students of Class {classLevel}</strong> ·{" "}
              <strong>{questions.length}</strong> question(s) ·{" "}
              <strong>{totalMarks}</strong> marks ·{" "}
              <strong>{durationMinutes}</strong> mins
            </span>
            <button
              type="submit"
              className="btn btn-primary tch-send"
              style={{ marginTop: 0 }}
              disabled={submitting}
            >
              {submitting
                ? "Publishing Mock Test..."
                : `Upload Mock Test for Class ${classLevel}`}
            </button>
          </div>
        </form>
      </section>

      {/* Published Mock Tests for Selected Class */}
      <section className="card tinted a-emerald has-doodle tch-block">
        <CardDoodle name="bulb" />
        <div className="tch-block-head">
          <span className="offer-ico">
            <Icon name="questions" size={22} />
          </span>
          <div>
            <h2>Published Mock Tests for Class {classLevel}</h2>
            <p className="muted tch-lead">
              Active mock tests available to all students of Class {classLevel}.
            </p>
          </div>
        </div>

        {classMocks.length === 0 ? (
          <p className="muted">No mock tests published for Class {classLevel} yet.</p>
        ) : (
          <ul className="tch-list">
            {classMocks.map((t) => {
              const qCount = t.questions?.length ?? t.questionIds?.length ?? 0;
              return (
                <li key={t.id} className="tch-item">
                  <div>
                    <strong>{t.title}</strong>
                    <span className="tch-class">Class {t.classLevel} · All students</span>
                    <small>
                      {t.subjectName ?? t.subjectId} · {qCount}{" "}
                      {qCount === 1 ? "question" : "questions"} · {t.totalMarks ?? qCount} marks ·{" "}
                      {t.durationMinutes} mins
                    </small>
                  </div>
                  <div className="tch-actions">
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ color: "var(--copper)" }}
                      onClick={() => setDeleteCandidate({ id: t.id, name: t.title })}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Confirmation Warning Modal */}
      {deleteCandidate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-title"
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.45)",
            backdropFilter: "blur(2px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "1rem",
          }}
          onClick={() => !deleting && setDeleteCandidate(null)}
        >
          <div
            className="card tinted a-copper"
            style={{
              maxWidth: "460px",
              width: "100%",
              backgroundColor: "var(--paper, #ffffff)",
              borderRadius: "14px",
              padding: "clamp(1rem, 4vw, 1.5rem)",
              boxShadow: "0 10px 30px rgba(0, 0, 0, 0.25)",
              border: "2px solid var(--copper, #dc2626)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.85rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span className="offer-ico" style={{ color: "var(--copper, #dc2626)" }}>
                  <Icon name="close" size={20} />
                </span>
                <h3 id="confirm-delete-title" style={{ margin: 0, fontSize: "1.2rem", color: "var(--ink, #1f2937)" }}>
                  Confirm Delete
                </h3>
              </div>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ padding: "0.2rem 0.5rem", minHeight: "auto" }}
                onClick={() => !deleting && setDeleteCandidate(null)}
                aria-label="Close"
              >
                <Icon name="close" size={16} />
              </button>
            </div>

            <p style={{ margin: "0 0 1.25rem", fontSize: "1rem", lineHeight: 1.5, color: "var(--ink, #1f2937)" }}>
              Are you sure you want to delete <strong>{deleteCandidate.name}</strong>?
            </p>

            <div className="row" style={{ justifyContent: "flex-end", gap: "0.75rem", flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setDeleteCandidate(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{
                  backgroundColor: "var(--copper, #dc2626)",
                  borderColor: "var(--copper, #dc2626)",
                  color: "#ffffff",
                }}
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  try {
                    await handleDeleteMock(deleteCandidate.id);
                  } finally {
                    setDeleting(false);
                    setDeleteCandidate(null);
                  }
                }}
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
