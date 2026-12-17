"use client";

import { useEffect, useState } from "react";
import Icon from "@/components/Icon";
import CardDoodle from "@/components/CardDoodle";
import { scopeText, useClassChoice } from "@/components/teacher/teacher";
import {
  BUILTIN_SUBJECTS,
  deleteQotdQuestion,
  getCachedTeacherQotd,
  getStoredCustomSubjects,
  getTodayDateString,
  loadTeacherQotd,
  saveQotdQuestion,
  saveStoredCustomSubject,
  type QotdInput,
  type QotdQuestion,
} from "@/lib/qotd";

export default function QotdPage() {
  const { sel } = useClassChoice();
  const classLevelInit = sel === "all" ? undefined : sel.startsWith("12") ? "12" : "10";
  const [questions, setQuestions] = useState<QotdQuestion[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  // Filters
  const [dateFilter, setDateFilter] = useState<"all" | "today" | "tomorrow" | "upcoming">("all");
  const [subjectFilter, setSubjectFilter] = useState("all");

  // Subject management
  const [customSubjects, setCustomSubjects] = useState<string[]>([]);
  const [isAddingSubject, setIsAddingSubject] = useState(false);
  const [newSubjectInput, setNewSubjectInput] = useState("");

  // Modal / Form state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const todayStr = getTodayDateString();
  const tomorrowStr = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return getTodayDateString(d);
  })();

  const [formSubject, setFormSubject] = useState("Mathematics");
  const [formClassLevel, setFormClassLevel] = useState("10");
  const [formDate, setFormDate] = useState(todayStr);
  const [formTime, setFormTime] = useState("08:00");
  const [isMCQ, setIsMCQ] = useState(false);
  const [formQuestion, setFormQuestion] = useState("");
  const [formOptions, setFormOptions] = useState<string[]>(["", "", "", ""]);
  const [mcqCorrectIndex, setMcqCorrectIndex] = useState(0);
  const [formAnswer, setFormAnswer] = useState("");
  const [formExplanation, setFormExplanation] = useState("");
  const [formIsActive, setFormIsActive] = useState(true);
  const [formError, setFormError] = useState("");

  // Load custom subjects and questions on mount
  useEffect(() => {
    setCustomSubjects(getStoredCustomSubjects());
    fetchQuestions();
  }, [sel]);

  async function fetchQuestions() {
    const classLevelParam = sel === "all" ? undefined : sel.startsWith("12") ? "12" : "10";
    const cached = getCachedTeacherQotd({ classLevel: classLevelParam });
    if (cached) {
      setQuestions(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    const data = await loadTeacherQotd({ classLevel: classLevelParam }, (synced) => {
      setQuestions(synced);
      setLoading(false);
    });
    setQuestions(data);
    setLoading(false);
  }

  const allSubjects = Array.from(new Set([...BUILTIN_SUBJECTS, ...customSubjects]));

  function handleCreateSubject() {
    const trimmed = newSubjectInput.trim();
    if (!trimmed) return;
    const updated = saveStoredCustomSubject(trimmed);
    setCustomSubjects(updated);
    setFormSubject(trimmed);
    setNewSubjectInput("");
    setIsAddingSubject(false);
  }

  function openCreateModal(defaultDate = todayStr) {
    setEditingId(null);
    setFormSubject(allSubjects[0] || "Mathematics");
    setFormClassLevel(sel === "all" ? "10" : sel.startsWith("12") ? "12" : "10");
    setFormDate(defaultDate);
    setFormTime("08:00");
    setIsMCQ(false);
    setFormQuestion("");
    setFormOptions(["", "", "", ""]);
    setMcqCorrectIndex(0);
    setFormAnswer("");
    setFormExplanation("");
    setFormIsActive(true);
    setFormError("");
    setModalOpen(true);
  }

  function openEditModal(q: QotdQuestion) {
    setEditingId(q.id);
    setFormSubject(q.subject || allSubjects[0] || "Mathematics");
    setFormClassLevel(String(q.class_level || "10"));
    setFormDate(q.scheduled_date || todayStr);
    setFormTime(q.scheduled_time ? q.scheduled_time.slice(0, 5) : "08:00");

    const hasOpts = Array.isArray(q.options) && q.options.length > 0;
    setIsMCQ(hasOpts);
    if (hasOpts) {
      setFormOptions(q.options ?? ["", "", "", ""]);
      const idx = (q.options ?? []).findIndex(
        (opt) => opt.trim().toLowerCase() === (q.correct_answer || "").trim().toLowerCase()
      );
      setMcqCorrectIndex(idx !== -1 ? idx : 0);
      setFormAnswer("");
    } else {
      setFormOptions(["", "", "", ""]);
      setFormAnswer(q.correct_answer || "");
    }

    setFormQuestion(q.question_text || "");
    setFormExplanation(q.explanation || "");
    setFormIsActive(q.is_active !== false);
    setFormError("");
    setModalOpen(true);
  }

  async function handleSaveQuestion(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");

    if (!formQuestion.trim()) {
      setFormError("Please enter the question text.");
      return;
    }
    if (!formSubject.trim()) {
      setFormError("Please select or enter a subject.");
      return;
    }
    if (!formDate.trim()) {
      setFormError("Please choose a scheduled date.");
      return;
    }

    let finalAnswer = "";
    let finalOptions: string[] | null = null;

    if (isMCQ) {
      const selectedOpt = (formOptions[mcqCorrectIndex] ?? "").trim();
      if (!selectedOpt) {
        setFormError("Please enter text for the selected correct option.");
        return;
      }
      const validOpts = formOptions.map((o) => o.trim()).filter(Boolean);
      if (validOpts.length < 2) {
        setFormError("Multiple Choice Questions require at least 2 non-empty options.");
        return;
      }
      finalOptions = validOpts;
      finalAnswer = selectedOpt;
    } else {
      if (!formAnswer.trim()) {
        setFormError("Please provide the reference/model answer so the AI can evaluate students' submissions.");
        return;
      }
      finalAnswer = formAnswer.trim();
    }

    setSaving(true);
    const input: QotdInput = {
      question_text: formQuestion.trim(),
      options: finalOptions,
      correct_answer: finalAnswer,
      explanation: formExplanation.trim() || null,
      subject: formSubject.trim(),
      class_level: formClassLevel,
      scheduled_date: formDate,
      scheduled_time: formTime ? `${formTime}:00` : "00:00:00",
      is_active: formIsActive,
    };

    const res = await saveQotdQuestion(input, editingId || undefined);
    setSaving(false);

    if (res) {
      setStatusMessage(editingId ? "Question updated successfully!" : "Question scheduled successfully!");
      setModalOpen(false);
      fetchQuestions();
      setTimeout(() => setStatusMessage(""), 4000);
    } else {
      setFormError("Failed to save to database. Please check connection and try again.");
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this Question of the Day?")) return;
    const ok = await deleteQotdQuestion(id);
    if (ok) {
      setStatusMessage("Question deleted.");
      fetchQuestions();
      setTimeout(() => setStatusMessage(""), 3000);
    } else {
      alert("Failed to delete question. Please try again.");
    }
  }

  // Filtered questions
  const filteredQuestions = questions.filter((q) => {
    if (subjectFilter !== "all" && q.subject.toLowerCase() !== subjectFilter.toLowerCase()) {
      return false;
    }
    if (dateFilter === "today") return q.scheduled_date === todayStr;
    if (dateFilter === "tomorrow") return q.scheduled_date === tomorrowStr;
    if (dateFilter === "upcoming") return q.scheduled_date >= todayStr;
    return true;
  });

  const todayCount = questions.filter((q) => q.scheduled_date === todayStr).length;
  const tomorrowCount = questions.filter((q) => q.scheduled_date === tomorrowStr).length;
  const upcomingCount = questions.filter((q) => q.scheduled_date > todayStr).length;

  return (
    <div className="tch-content">
      <section className="card tinted a-emerald has-doodle tch-block">
        <CardDoodle name="bulb" />
        <div className="tch-block-head" style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
          <div style={{ display: "flex", gap: "1rem", alignItems: "flex-start" }}>
            <span className="offer-ico">
              <Icon name="questions" size={24} />
            </span>
            <div>
              <h2>Question of the Day</h2>
              <p className="muted tch-lead" style={{ margin: "0.25rem 0 0" }}>
                Daily bite-sized practice for {scopeText(sel)}. Teachers can schedule questions in advance for their subjects.
                AI evaluates student answers using your model solutions.
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn"
            style={{
              background: "var(--yellow)",
              color: "var(--navy-deep)",
              fontWeight: 800,
              padding: "0.6rem 1.25rem",
              borderRadius: "999px",
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
              border: 0,
              cursor: "pointer",
            }}
            onClick={() => openCreateModal()}
          >
            <span>+</span> Schedule Question
          </button>
        </div>

        {/* Quick Date Counters */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "0.75rem", margin: "1.2rem 0 0.5rem" }}>
          <div style={{ padding: "0.75rem 1rem", borderRadius: "12px", background: "color-mix(in srgb, var(--surface) 60%, transparent)", border: "1px solid var(--line)" }}>
            <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)", textTransform: "uppercase", fontWeight: 700 }}>Today ({todayStr})</div>
            <div style={{ fontSize: "1.4rem", fontWeight: 800, color: "var(--yellow)", marginTop: "0.2rem" }}>
              {todayCount} {todayCount === 1 ? "Subject" : "Subjects"}
            </div>
          </div>
          <div style={{ padding: "0.75rem 1rem", borderRadius: "12px", background: "color-mix(in srgb, var(--surface) 60%, transparent)", border: "1px solid var(--line)" }}>
            <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)", textTransform: "uppercase", fontWeight: 700 }}>Tomorrow ({tomorrowStr})</div>
            <div style={{ fontSize: "1.4rem", fontWeight: 800, color: "var(--sand)", marginTop: "0.2rem" }}>
              {tomorrowCount} {tomorrowCount === 1 ? "Subject" : "Subjects"}
            </div>
          </div>
          <div style={{ padding: "0.75rem 1rem", borderRadius: "12px", background: "color-mix(in srgb, var(--surface) 60%, transparent)", border: "1px solid var(--line)" }}>
            <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)", textTransform: "uppercase", fontWeight: 700 }}>Advance Planned</div>
            <div style={{ fontSize: "1.4rem", fontWeight: 800, color: "var(--ink)", marginTop: "0.2rem" }}>
              {upcomingCount} Questions
            </div>
          </div>
        </div>

        {statusMessage && (
          <div className="notice" role="status" style={{ marginTop: "1rem", borderColor: "var(--sage)" }}>
            {statusMessage}
          </div>
        )}
      </section>

      {/* Filter and Management Bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center" }}>
          <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--ink-soft)" }}>Show:</span>
          {(["all", "today", "tomorrow", "upcoming"] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              className={`tch-tag ${dateFilter === filter ? "ok" : ""}`}
              style={{
                cursor: "pointer",
                padding: "4px 12px",
                background: dateFilter === filter ? "var(--yellow)" : undefined,
                color: dateFilter === filter ? "var(--navy-deep)" : undefined,
                borderColor: dateFilter === filter ? "var(--yellow)" : undefined,
              }}
              onClick={() => setDateFilter(filter)}
            >
              {filter === "all" ? "All Dates" : filter.charAt(0).toUpperCase() + filter.slice(1)}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <label htmlFor="subject-filter" style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--ink-soft)" }}>
            Subject:
          </label>
          <select
            id="subject-filter"
            className="tch-input"
            style={{ width: "auto", minWidth: "140px", padding: "0.35rem 0.75rem", fontSize: "0.88rem" }}
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
          >
            <option value="all">All Subjects</option>
            {allSubjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Question List Cards */}
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {loading ? (
          <div className="notice" style={{ textAlign: "center", padding: "2rem" }}>
            Loading questions from database...
          </div>
        ) : filteredQuestions.length === 0 ? (
          <div className="card" style={{ textAlign: "center", padding: "2.5rem 1rem", border: "1.5px dashed var(--line)" }}>
            <p style={{ fontSize: "1.1rem", fontWeight: 700, margin: "0 0 0.5rem" }}>
              No questions found for this selection.
            </p>
            <p className="muted" style={{ margin: "0 0 1.2rem", fontSize: "0.9rem" }}>
              Upload a Question of the Day for your subject to keep students engaged daily.
            </p>
            <button
              type="button"
              className="btn"
              style={{ background: "var(--yellow)", color: "var(--navy-deep)", fontWeight: 800, padding: "0.5rem 1.2rem", borderRadius: "999px" }}
              onClick={() => openCreateModal()}
            >
              + Create Question
            </button>
          </div>
        ) : (
          filteredQuestions.map((q) => {
            const isToday = q.scheduled_date === todayStr;
            const isTomorrow = q.scheduled_date === tomorrowStr;
            const isFuture = q.scheduled_date > todayStr;
            const hasOptions = Array.isArray(q.options) && q.options.length > 0;

            return (
              <div
                key={q.id}
                className="card"
                style={{
                  position: "relative",
                  padding: "1.25rem 1.4rem",
                  border: isToday ? "1.5px solid var(--yellow)" : "1px solid var(--line)",
                  background: isToday
                    ? "color-mix(in srgb, var(--yellow) 6%, var(--surface))"
                    : "var(--surface)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" }}>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", alignItems: "center" }}>
                    <span
                      style={{
                        padding: "3px 10px",
                        borderRadius: "999px",
                        fontSize: "0.75rem",
                        fontWeight: 800,
                        background: isToday ? "var(--yellow)" : isTomorrow ? "var(--sand-tone)" : "color-mix(in srgb, var(--ink) 12%, transparent)",
                        color: isToday ? "var(--navy-deep)" : "var(--ink)",
                      }}
                    >
                      {isToday ? "Today" : isTomorrow ? "Tomorrow" : q.scheduled_date}
                    </span>
                    <span className="tch-tag" style={{ background: "color-mix(in srgb, var(--blue) 25%, transparent)", fontWeight: 700 }}>
                      Class {q.class_level}
                    </span>
                    <span className="tch-tag" style={{ fontWeight: 800, color: "var(--yellow)", borderColor: "var(--yellow)" }}>
                      {q.subject}
                    </span>
                    <span className="tch-tag" style={{ fontSize: "0.72rem" }}>
                      {hasOptions ? "MCQ" : "Subjective · AI Evaluated"}
                    </span>
                    {!q.is_active && (
                      <span className="tch-tag" style={{ background: "color-mix(in srgb, var(--ink) 15%, transparent)" }}>
                        Draft / Inactive
                      </span>
                    )}
                  </div>

                  <div style={{ display: "flex", gap: "0.4rem" }}>
                    <button
                      type="button"
                      className="tch-back"
                      style={{ minHeight: "32px", padding: "2px 10px", fontSize: "0.78rem" }}
                      onClick={() => openEditModal(q)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="tch-back"
                      style={{ minHeight: "32px", padding: "2px 10px", fontSize: "0.78rem", color: "var(--orange)", borderColor: "color-mix(in srgb, var(--orange) 30%, transparent)" }}
                      onClick={() => handleDelete(q.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>

                <div style={{ fontSize: "1.05rem", fontWeight: 600, color: "var(--ink)", lineHeight: 1.4, marginBottom: "0.75rem" }}>
                  {q.question_text}
                </div>

                {hasOptions && (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.45rem", marginBottom: "0.75rem" }}>
                    {q.options!.map((opt, i) => {
                      const isCorrect = opt.trim().toLowerCase() === (q.correct_answer || "").trim().toLowerCase();
                      return (
                        <div
                          key={i}
                          style={{
                            padding: "0.45rem 0.75rem",
                            borderRadius: "8px",
                            fontSize: "0.85rem",
                            border: isCorrect ? "1.5px solid var(--sage)" : "1px solid var(--line)",
                            background: isCorrect ? "color-mix(in srgb, var(--sage) 20%, transparent)" : "color-mix(in srgb, var(--bg) 50%, transparent)",
                            display: "flex",
                            alignItems: "center",
                            gap: "0.5rem",
                          }}
                        >
                          <span style={{ fontWeight: 800, color: isCorrect ? "var(--sage)" : "var(--ink-muted)" }}>
                            {String.fromCharCode(65 + i)}.
                          </span>
                          <span>{opt}</span>
                          {isCorrect && (
                            <span style={{ marginLeft: "auto", fontSize: "0.75rem", fontWeight: 800, color: "var(--sage)" }}>
                              ✓ Correct
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <div style={{ padding: "0.65rem 0.85rem", borderRadius: "10px", background: "color-mix(in srgb, var(--bg) 40%, transparent)", fontSize: "0.85rem", marginTop: "0.5rem" }}>
                  <div style={{ display: "flex", gap: "0.4rem", alignItems: "baseline", marginBottom: "0.25rem" }}>
                    <strong style={{ color: "var(--ink-soft)" }}>Correct Answer:</strong>
                    <span style={{ color: "var(--ink)" }}>{q.correct_answer}</span>
                  </div>
                  {q.explanation && (
                    <div style={{ display: "flex", gap: "0.4rem", alignItems: "baseline" }}>
                      <strong style={{ color: "var(--ink-soft)" }}>Explanation:</strong>
                      <span className="muted">{q.explanation}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* CREATE / EDIT MODAL */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "0.5rem",
            background: "rgba(0, 0, 0, 0.75)",
            backdropFilter: "blur(6px)",
            boxSizing: "border-box",
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div
            className="card tch-modal-card"
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.2rem" }}>
              <h3 style={{ margin: 0, fontSize: "1.3rem", fontWeight: 800 }}>
                {editingId ? "Edit Question of the Day" : "Schedule New Question of the Day"}
              </h3>
              <button
                type="button"
                className="tch-tag"
                style={{ cursor: "pointer", fontSize: "1rem", padding: "2px 8px" }}
                onClick={() => setModalOpen(false)}
              >
                ✕
              </button>
            </div>

            {formError && (
              <p className="notice" role="alert" style={{ margin: "0 0 1rem", borderColor: "var(--orange)", color: "var(--orange)" }}>
                {formError}
              </p>
            )}

            <form onSubmit={handleSaveQuestion} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {/* Row 1: Subject (with custom subject adder) & Class */}
              <div className="tch-modal-grid">
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem" }}>
                    <label className="tch-label" htmlFor="form-subject" style={{ margin: 0 }}>
                      Subject
                    </label>
                    <button
                      type="button"
                      style={{
                        background: "none",
                        border: "none",
                        color: "var(--yellow)",
                        fontSize: "0.78rem",
                        fontWeight: 700,
                        cursor: "pointer",
                        textDecoration: "underline",
                      }}
                      onClick={() => setIsAddingSubject((prev) => !prev)}
                    >
                      {isAddingSubject ? "Cancel" : "+ Add New Subject"}
                    </button>
                  </div>

                  {isAddingSubject ? (
                    <div style={{ display: "flex", gap: "0.4rem" }}>
                      <input
                        type="text"
                        className="tch-input"
                        placeholder="e.g. Computer Science"
                        value={newSubjectInput}
                        onChange={(e) => setNewSubjectInput(e.target.value)}
                        autoFocus
                      />
                      <button
                        type="button"
                        className="btn"
                        style={{ background: "var(--yellow)", color: "var(--navy-deep)", fontWeight: 700, padding: "0 0.8rem", borderRadius: "10px" }}
                        onClick={handleCreateSubject}
                      >
                        Add
                      </button>
                    </div>
                  ) : (
                    <select
                      id="form-subject"
                      className="tch-input"
                      value={formSubject}
                      onChange={(e) => setFormSubject(e.target.value)}
                    >
                      {allSubjects.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="tch-label" htmlFor="form-class" style={{ margin: "0 0 0.25rem" }}>
                    Class Level
                  </label>
                  <select
                    id="form-class"
                    className="tch-input"
                    value={formClassLevel}
                    onChange={(e) => setFormClassLevel(e.target.value)}
                  >
                    <option value="10">Class 10</option>
                    <option value="12">Class 12</option>
                  </select>
                </div>
              </div>

              {/* Row 2: Scheduled Date & Quick Chips */}
              <div>
                <label className="tch-label" htmlFor="form-date" style={{ margin: "0 0 0.25rem" }}>
                  Scheduled Date (Day to go live)
                </label>
                <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap", marginBottom: "0.4rem" }}>
                  <input
                    id="form-date"
                    type="date"
                    className="tch-input"
                    style={{ flex: "1 1 180px" }}
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    required
                  />
                  <div style={{ display: "flex", gap: "0.3rem", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="tch-tag"
                      style={{ cursor: "pointer", background: formDate === todayStr ? "var(--yellow)" : undefined, color: formDate === todayStr ? "var(--navy-deep)" : undefined }}
                      onClick={() => setFormDate(todayStr)}
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      className="tch-tag"
                      style={{ cursor: "pointer", background: formDate === tomorrowStr ? "var(--yellow)" : undefined, color: formDate === tomorrowStr ? "var(--navy-deep)" : undefined }}
                      onClick={() => setFormDate(tomorrowStr)}
                    >
                      Tomorrow
                    </button>
                    <button
                      type="button"
                      className="tch-tag"
                      style={{ cursor: "pointer" }}
                      onClick={() => {
                        const d = new Date();
                        d.setDate(d.getDate() + 2);
                        setFormDate(getTodayDateString(d));
                      }}
                    >
                      +2 Days
                    </button>
                    <button
                      type="button"
                      className="tch-tag"
                      style={{ cursor: "pointer" }}
                      onClick={() => {
                        const d = new Date();
                        d.setDate(d.getDate() + 5);
                        setFormDate(getTodayDateString(d));
                      }}
                    >
                      +5 Days
                    </button>
                  </div>
                </div>
              </div>

              {/* Question Type Toggle: MCQ vs Subjective (Wraps to next line if screen is narrow) */}
              <div>
                <span className="tch-label" style={{ margin: "0 0 0.35rem" }}>
                  Question Type
                </span>
                <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap", width: "100%" }}>
                  <button
                    type="button"
                    className={`tch-tag ${!isMCQ ? "ok" : ""}`}
                    style={{
                      flex: "1 1 180px",
                      minHeight: "42px",
                      justifyContent: "center",
                      padding: "0.55rem 0.8rem",
                      cursor: "pointer",
                      fontSize: "0.9rem",
                      fontWeight: 700,
                      background: !isMCQ ? "var(--yellow)" : undefined,
                      color: !isMCQ ? "var(--navy-deep)" : undefined,
                      textAlign: "center",
                      whiteSpace: "normal",
                      boxSizing: "border-box",
                    }}
                    onClick={() => setIsMCQ(false)}
                  >
                    📝 Subjective (AI Evaluated)
                  </button>
                  <button
                    type="button"
                    className={`tch-tag ${isMCQ ? "ok" : ""}`}
                    style={{
                      flex: "1 1 180px",
                      minHeight: "42px",
                      justifyContent: "center",
                      padding: "0.55rem 0.8rem",
                      cursor: "pointer",
                      fontSize: "0.9rem",
                      fontWeight: 700,
                      background: isMCQ ? "var(--yellow)" : undefined,
                      color: isMCQ ? "var(--navy-deep)" : undefined,
                      textAlign: "center",
                      whiteSpace: "normal",
                      boxSizing: "border-box",
                    }}
                    onClick={() => setIsMCQ(true)}
                  >
                    🔘 Multiple Choice (MCQ)
                  </button>
                </div>
              </div>

              {/* Question Text */}
              <div>
                <label className="tch-label" htmlFor="form-q">
                  Question Text
                </label>
                <textarea
                  id="form-q"
                  className="tch-input"
                  rows={3}
                  value={formQuestion}
                  onChange={(e) => setFormQuestion(e.target.value)}
                  placeholder="Type the question for the students..."
                  required
                />
              </div>

              {/* MCQ Options vs Subjective Reference Answer */}
              {isMCQ ? (
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
                    <span className="tch-label" style={{ margin: 0 }}>
                      MCQ Options (Select the correct option)
                    </span>
                    {formOptions.length < 6 && (
                      <button
                        type="button"
                        style={{ background: "none", border: "none", color: "var(--yellow)", fontSize: "0.78rem", fontWeight: 700, cursor: "pointer", textDecoration: "underline" }}
                        onClick={() => setFormOptions([...formOptions, ""])}
                      >
                        + Add Option
                      </button>
                    )}
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
                    {formOptions.map((opt, i) => (
                      <div
                        key={i}
                        className="tch-mcq-opt-row"
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "0.45rem",
                          padding: "0.75rem",
                          borderRadius: "10px",
                          border: "1px solid var(--line)",
                          background: "color-mix(in srgb, var(--surface) 60%, transparent)",
                          width: "100%",
                          boxSizing: "border-box",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
                          <label
                            htmlFor={`opt-radio-${i}`}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.45rem",
                              fontWeight: mcqCorrectIndex === i ? 800 : 600,
                              color: mcqCorrectIndex === i ? "var(--emerald)" : "var(--ink)",
                              cursor: "pointer",
                            }}
                          >
                            <input
                              type="radio"
                              name="mcq-correct"
                              id={`opt-radio-${i}`}
                              checked={mcqCorrectIndex === i}
                              onChange={() => setMcqCorrectIndex(i)}
                              style={{ width: "18px", height: "18px", accentColor: "var(--yellow)", cursor: "pointer" }}
                            />
                            <span>Option {String.fromCharCode(65 + i)}</span>
                            {mcqCorrectIndex === i && (
                              <span className="tch-tag ok" style={{ fontSize: "0.7rem", padding: "1px 6px", marginLeft: "0.2rem" }}>
                                Correct Answer
                              </span>
                            )}
                          </label>

                          {formOptions.length > 2 && (
                            <button
                              type="button"
                              className="btn btn-ghost"
                              style={{ padding: "0.2rem 0.5rem", minHeight: "28px", fontSize: "0.8rem", color: "var(--copper)" }}
                              onClick={() => {
                                const copy = formOptions.filter((_, idx) => idx !== i);
                                setFormOptions(copy);
                                if (mcqCorrectIndex >= copy.length) setMcqCorrectIndex(0);
                              }}
                            >
                              Remove
                            </button>
                          )}
                        </div>

                        <div style={{ width: "100%" }}>
                          <input
                            type="text"
                            className="tch-input"
                            style={{ width: "100%", display: "block", padding: "0.55rem 0.75rem", boxSizing: "border-box" }}
                            placeholder={`Enter Option ${String.fromCharCode(65 + i)} text...`}
                            value={opt}
                            onChange={(e) => {
                              const copy = [...formOptions];
                              copy[i] = e.target.value;
                              setFormOptions(copy);
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <small className="muted" style={{ display: "block", marginTop: "0.35rem" }}>
                    Click the radio button next to the option that is the correct answer.
                  </small>
                </div>
              ) : (
                <div>
                  <label className="tch-label" htmlFor="form-answer">
                    Correct Answer (Used by AI to evaluate student submissions)
                  </label>
                  <textarea
                    id="form-answer"
                    className="tch-input"
                    rows={3}
                    value={formAnswer}
                    onChange={(e) => setFormAnswer(e.target.value)}
                    placeholder="Provide the complete, correct answer. The AI will evaluate the student's submission against this reference..."
                    required
                  />
                  <small className="muted" style={{ display: "block", marginTop: "0.25rem" }}>
                    🤖 The AI evaluator checks student answers against this solution, assessing key concepts and formulas.
                  </small>
                </div>
              )}

              {/* Explanation */}
              <div>
                <label className="tch-label" htmlFor="form-expl">
                  Teacher's Explanation (Shown to students after answering)
                </label>
                <textarea
                  id="form-expl"
                  className="tch-input"
                  rows={2}
                  value={formExplanation}
                  onChange={(e) => setFormExplanation(e.target.value)}
                  placeholder="Explain why this answer is correct or show steps/diagram notes..."
                />
              </div>

              {/* Active Toggle */}
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <input
                  id="form-active"
                  type="checkbox"
                  checked={formIsActive}
                  onChange={(e) => setFormIsActive(e.target.checked)}
                  style={{ width: "18px", height: "18px", accentColor: "var(--yellow)" }}
                />
                <label htmlFor="form-active" style={{ fontSize: "0.9rem", fontWeight: 600, cursor: "pointer" }}>
                  Active (Students can see and answer this question on its scheduled date)
                </label>
              </div>

              {/* Actions */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.75rem", flexWrap: "wrap", width: "100%" }}>
                <button
                  type="button"
                  className="tch-back"
                  style={{ flex: "1 1 100px", minHeight: "42px", justifyContent: "center", textAlign: "center" }}
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn"
                  style={{
                    flex: "1 1 160px",
                    minHeight: "42px",
                    background: "var(--yellow)",
                    color: "var(--navy-deep)",
                    fontWeight: 800,
                    padding: "0.6rem 1.4rem",
                    borderRadius: "999px",
                    border: 0,
                    cursor: saving ? "wait" : "pointer",
                    textAlign: "center",
                    justifyContent: "center",
                  }}
                  disabled={saving}
                >
                  {saving ? "Saving..." : editingId ? "Update Question" : "Publish Question"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
