import { getSupabaseAdmin, HttpError } from "../config/supabaseAdmin";
import { serverCache } from "../lib/serverCache";

export type QotdRecord = {
  id: string;
  question_text: string;
  options: string[] | null;
  correct_answer: string;
  explanation: string | null;
  subject: string;
  class_level: number;
  scheduled_date: string;
  scheduled_time: string | null;
  teacher_id: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type QotdInput = {
  question_text: string;
  options?: string[] | null;
  correct_answer: string;
  explanation?: string | null;
  subject: string;
  class_level: string | number;
  scheduled_date: string;
  scheduled_time?: string | null;
  is_active?: boolean;
};

export type QotdEvaluationResult = {
  isCorrect: boolean;
  accuracyPercent: number;
  feedback: string;
  /** Only sent after a real attempt; an empty submission must not reveal the key. */
  correctAnswer?: string;
  explanation?: string | null;
};

const QOTD_COLUMNS = "id, question_text, options, correct_answer, explanation, subject, class_level, scheduled_date, scheduled_time, teacher_id, is_active, created_at, updated_at";
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (val: unknown): val is string => typeof val === "string" && UUID_REGEX.test(val);

const isValidGeminiKey = (k: string) => k.length >= 20 && !/^gemini-/i.test(k);

export function getTodayDateString(d = new Date()): string {
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().split("T")[0];
}

const CANDIDATE_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-flash-lite-latest",
  "gemini-flash-latest",
];

/** Resolve a valid teacher profile UUID so the NOT NULL foreign key constraint is always met */
async function resolveTeacherId(candidate: string | null | undefined): Promise<string> {
  if (isUuid(candidate)) {
    return candidate;
  }
  const admin = getSupabaseAdmin();
  const { data } = await admin
    .from("profiles")
    .select("id")
    .in("role", ["teacher", "admin"])
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (data?.id) return data.id;

  // Fallback to any profile in the database
  const { data: anyProfile } = await admin.from("profiles").select("id").limit(1).maybeSingle();
  if (anyProfile?.id) return anyProfile.id;

  throw new HttpError(400, "No teacher or admin profile found in database to assign as question author.");
}

/**
 * Loads the entire QOTD table into Server RAM once (3 min fresh + 10 min SWR)
 * so all date, class, subject, and teacher filtering is computed by the Server CPU.
 */
async function loadAllQotdDataset(): Promise<QotdRecord[]> {
  return serverCache.getOrFetch<QotdRecord[]>(
    "qotd:dataset:all",
    async () => {
      const admin = getSupabaseAdmin();
      const { data, error } = await admin
        .from("qotd")
        .select(QOTD_COLUMNS)
        .order("scheduled_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(500);

      if (error) {
        console.error("loadAllQotdDataset error:", error.message);
        throw new HttpError(500, `Failed to load questions from database: ${error.message}`);
      }
      return (data || []).map(normalizeRecord);
    },
    {
      ttlMs: 3 * 60 * 1000,
      staleWhileRevalidateMs: 10 * 60 * 1000,
      tags: ["qotd"],
    }
  );
}

/**
 * List active questions for students for a specific date and class, filtered in Server RAM.
 */
export async function listActiveQotd(filter: {
  classLevel?: string | number;
  date?: string;
  subject?: string;
}): Promise<Array<Omit<QotdRecord, "correct_answer" | "explanation"> & { hasExplanation: boolean }>> {
  const date = filter.date || getTodayDateString();
  const classNum =
    filter.classLevel !== undefined && filter.classLevel !== null && filter.classLevel !== ""
      ? Number(filter.classLevel)
      : null;
  const subjLower = filter.subject ? filter.subject.trim().toLowerCase() : null;

  const all = await loadAllQotdDataset();
  return all
    .filter((r) => r.is_active && r.scheduled_date === date)
    .filter((r) => (classNum && !Number.isNaN(classNum) ? Number(r.class_level) === classNum : true))
    .filter((r) => (subjLower ? r.subject.toLowerCase() === subjLower : true))
    .sort((a, b) => a.subject.localeCompare(b.subject) || a.created_at.localeCompare(b.created_at))
    .map(sanitizeForStudent);
}

/**
 * List all questions for teachers/admins, filtered in Server RAM.
 */
export async function listAllQotd(filter: {
  teacherId?: string;
  date?: string;
  subject?: string;
  classLevel?: string | number;
} = {}): Promise<QotdRecord[]> {
  const all = await loadAllQotdDataset();
  const classNum =
    filter.classLevel !== undefined && filter.classLevel !== null && filter.classLevel !== ""
      ? Number(filter.classLevel)
      : null;
  const subjLower = filter.subject ? filter.subject.trim().toLowerCase() : null;

  return all
    .filter((r) => (filter.date ? r.scheduled_date === filter.date : true))
    .filter((r) => (subjLower ? r.subject.toLowerCase() === subjLower : true))
    .filter((r) => (classNum && !Number.isNaN(classNum) ? Number(r.class_level) === classNum : true))
    .filter((r) => (filter.teacherId && isUuid(filter.teacherId) ? r.teacher_id === filter.teacherId : true));
}

export async function getQotdById(id: string): Promise<QotdRecord | null> {
  const all = await loadAllQotdDataset().catch(() => []);
  const hit = all.find((q) => q.id === id);
  if (hit) return hit;

  return serverCache.getOrFetch<QotdRecord | null>(
    `qotd:id:${id}`,
    async () => {
      const admin = getSupabaseAdmin();
      const { data, error } = await admin.from("qotd").select(QOTD_COLUMNS).eq("id", id).maybeSingle();
      if (error) {
        console.error("getQotdById error:", error.message);
        throw new HttpError(500, `Database error fetching question: ${error.message}`);
      }
      return data ? normalizeRecord(data) : null;
    },
    {
      ttlMs: 3 * 60 * 1000,
      staleWhileRevalidateMs: 10 * 60 * 1000,
      tags: ["qotd"],
    }
  );
}

export async function createQotd(teacherId: string | null, input: QotdInput): Promise<QotdRecord> {
  const admin = getSupabaseAdmin();
  const scheduledDate = input.scheduled_date || getTodayDateString();
  const options = Array.isArray(input.options) && input.options.length > 0 ? input.options.map(String) : null;
  const authorTeacherId = await resolveTeacherId(teacherId);
  const classNum = Number(input.class_level) === 12 ? 12 : 10;

  const payload = {
    question_text: input.question_text.trim(),
    options,
    correct_answer: input.correct_answer.trim(),
    explanation: input.explanation ? input.explanation.trim() : null,
    subject: input.subject.trim(),
    class_level: classNum,
    scheduled_date: scheduledDate,
    scheduled_time: input.scheduled_time || "00:00:00",
    teacher_id: authorTeacherId,
    is_active: input.is_active !== false,
  };

  const { data, error } = await admin.from("qotd").insert([payload]).select(QOTD_COLUMNS).single();
  if (error) {
    console.error("createQotd error:", error.message);
    throw new HttpError(400, `Failed to create Question of the Day in database: ${error.message}`);
  }

  serverCache.invalidateByTags("qotd");
  return normalizeRecord(data);
}

export async function updateQotd(id: string, input: Partial<QotdInput>): Promise<QotdRecord> {
  const admin = getSupabaseAdmin();
  const patch: Record<string, any> = {};
  if (input.question_text !== undefined) patch.question_text = input.question_text.trim();
  if (input.options !== undefined) {
    patch.options = Array.isArray(input.options) && input.options.length > 0 ? input.options.map(String) : null;
  }
  if (input.correct_answer !== undefined) patch.correct_answer = input.correct_answer.trim();
  if (input.explanation !== undefined) patch.explanation = input.explanation ? input.explanation.trim() : null;
  if (input.subject !== undefined) patch.subject = input.subject.trim();
  if (input.class_level !== undefined) {
    patch.class_level = Number(input.class_level) === 12 ? 12 : 10;
  }
  if (input.scheduled_date !== undefined) patch.scheduled_date = input.scheduled_date;
  if (input.scheduled_time !== undefined) patch.scheduled_time = input.scheduled_time;
  if (input.is_active !== undefined) patch.is_active = Boolean(input.is_active);

  const { data, error } = await admin.from("qotd").update(patch).eq("id", id).select(QOTD_COLUMNS).single();
  if (error) {
    console.error("updateQotd error:", error.message);
    throw new HttpError(400, `Failed to update question in database: ${error.message}`);
  }
  if (!data) throw new HttpError(404, "Question not found in database.");

  serverCache.invalidateByTags("qotd");
  return normalizeRecord(data);
}

export async function deleteQotd(id: string): Promise<boolean> {
  const admin = getSupabaseAdmin();
  const { error } = await admin.from("qotd").delete().eq("id", id);
  if (error) {
    console.error("deleteQotd error:", error.message);
    throw new HttpError(400, `Failed to delete question from database: ${error.message}`);
  }
  serverCache.invalidateByTags("qotd");
  return true;
}

export async function evaluateQotdAnswer(
  qotdId: string,
  studentAnswer: string
): Promise<QotdEvaluationResult> {
  const question = await getQotdById(qotdId);
  if (!question || !question.is_active || question.scheduled_date > getTodayDateString()) {
    throw new HttpError(404, "Question not found in database.");
  }

  const trimmedAnswer = (studentAnswer || "").trim();
  if (!trimmedAnswer) {
    // Do not include correctAnswer / explanation here: submitting an empty answer
    // used to hand out the answer key without an attempt.
    return {
      isCorrect: false,
      accuracyPercent: 0,
      feedback: "Please provide an answer before submitting.",
    };
  }

  // MCQ Question Check
  if (Array.isArray(question.options) && question.options.length > 0) {
    const expected = question.correct_answer.trim().toLowerCase();
    const actual = trimmedAnswer.toLowerCase();

    let isCorrect = actual === expected;
    if (!isCorrect) {
      const letterMatch = expected.match(/^([a-d])\b/i) || expected.match(/option\s+([a-d])/i);
      const studentMatch = actual.match(/^([a-d])\b/i) || actual.match(/option\s+([a-d])/i);
      if (letterMatch && studentMatch && letterMatch[1].toLowerCase() === studentMatch[1].toLowerCase()) {
        isCorrect = true;
      }
    }
    if (!isCorrect) {
      const idx = question.options.findIndex((opt) => opt.trim().toLowerCase() === actual);
      if (idx !== -1) {
        const expectedIdx = question.options.findIndex((opt) => opt.trim().toLowerCase() === expected);
        if (expectedIdx !== -1 && idx === expectedIdx) {
          isCorrect = true;
        }
      }
    }

    return {
      isCorrect,
      accuracyPercent: isCorrect ? 100 : 0,
      feedback: isCorrect
        ? "Excellent! You picked the correct answer."
        : `Incorrect. The correct answer is: ${question.correct_answer}`,
      correctAnswer: question.correct_answer,
      explanation: question.explanation,
    };
  }

  // Subjective / Conceptual: AI Evaluation
  const aiResult = await evaluateWithGemini(question, trimmedAnswer);
  if (aiResult) {
    return {
      isCorrect: aiResult.isCorrect,
      accuracyPercent: aiResult.accuracyPercent,
      feedback: aiResult.feedback,
      correctAnswer: question.correct_answer,
      explanation: question.explanation,
    };
  }

  const heuristicResult = evaluateWithHeuristics(question, trimmedAnswer);
  return {
    isCorrect: heuristicResult.isCorrect,
    accuracyPercent: heuristicResult.accuracyPercent,
    feedback: heuristicResult.feedback,
    correctAnswer: question.correct_answer,
    explanation: question.explanation,
  };
}

async function evaluateWithGemini(
  question: QotdRecord,
  studentAnswer: string
): Promise<{ isCorrect: boolean; accuracyPercent: number; feedback: string } | null> {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.AI_API_KEY || "").trim();
  if (!isValidGeminiKey(apiKey)) return null;

  const preferredModel = (process.env.GEMINI_MODEL || process.env.PRIMARY_GEMINI_MODEL || "").trim();
  const modelsToTry = [preferredModel, ...CANDIDATE_MODELS].filter(
    (m, i, arr) => m && arr.indexOf(m) === i
  );

  const systemPrompt = [
    `You are an encouraging, expert CBSE Class ${question.class_level} teacher evaluating a student's answer for the Question of the Day.`,
    `Subject: ${question.subject}.`,
    `The teacher has provided their official reference/model answer and explanation.`,
    `Your goal: Evaluate whether the student gave the right answer by comparing their response to the teacher's reference answer.`,
    `Rules:`,
    `- If the student conveys the essential concepts or correct numerical/formula solution (even in their own phrasing), count it as correct (accuracy >= 75%).`,
    `- If the student is partially correct or mentioned some key points, give proportional accuracy (40% - 70%).`,
    `- If incorrect or irrelevant, give accuracy < 40%.`,
    `- Keep your feedback concise (1-2 sentences), warm, and constructive.`,
    `- Output ONLY valid JSON with this exact structure:`,
    `{"isCorrect": boolean, "accuracyPercent": number, "feedback": "string"}`,
  ].join("\n");

  const userPrompt = [
    `Question: ${question.question_text}`,
    `Teacher's Reference Answer: ${question.correct_answer}`,
    question.explanation ? `Teacher's Explanation: ${question.explanation}` : "",
    `Student's Answer: ${studentAnswer}`,
  ]
    .filter(Boolean)
    .join("\n");

  for (const model of modelsToTry) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 250,
            responseMimeType: "application/json",
          },
        }),
        signal: AbortSignal.timeout(8_000),
      });

      if (!res.ok) continue;

      const data: any = await res.json();
      const rawText: string = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? "";
      if (!rawText) continue;

      const cleaned = rawText.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
      const parsed = JSON.parse(cleaned);

      if (typeof parsed.accuracyPercent === "number") {
        const accuracy = Math.min(100, Math.max(0, Math.round(parsed.accuracyPercent)));
        const isCorrect = typeof parsed.isCorrect === "boolean" ? parsed.isCorrect : accuracy >= 60;
        const feedback = typeof parsed.feedback === "string" && parsed.feedback.trim()
          ? parsed.feedback.trim()
          : isCorrect
          ? "Good job! Your answer matches the teacher's key ideas."
          : "Not quite there yet. Review the teacher's explanation below.";
        return { isCorrect, accuracyPercent: accuracy, feedback };
      }
    } catch {
      continue;
    }
  }

  return null;
}

function evaluateWithHeuristics(
  question: QotdRecord,
  studentAnswer: string
): { isCorrect: boolean; accuracyPercent: number; feedback: string } {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  const stopWords = new Set([
    "the", "is", "at", "which", "on", "and", "a", "an", "in", "to", "for", "of", "with", "by", "that", "this", "it",
    "as", "be", "are", "was", "were", "from", "or", "an", "into", "has", "have", "had", "its", "then", "their"
  ]);

  const teacherWords = norm(question.correct_answer)
    .split(" ")
    .filter((w) => w.length > 2 && !stopWords.has(w));

  const studentText = norm(studentAnswer);
  const studentWords = new Set(studentText.split(" "));

  if (teacherWords.length === 0) {
    const isExact = studentText === norm(question.correct_answer);
    return {
      isCorrect: isExact,
      accuracyPercent: isExact ? 100 : 50,
      feedback: isExact ? "Accurate answer!" : "Compare your response with the teacher's answer.",
    };
  }

  const hits = teacherWords.filter((w) => studentWords.has(w)).length;
  const matchRatio = hits / teacherWords.length;
  const accuracyPercent = Math.min(100, Math.round(matchRatio * 100));

  const isCorrect = accuracyPercent >= 50;
  let feedback = "";
  if (accuracyPercent >= 80) {
    feedback = "Great answer! You covered the core ideas from the teacher's explanation.";
  } else if (accuracyPercent >= 50) {
    feedback = "Good attempt! You included several key concepts from the teacher's answer.";
  } else {
    feedback = "Not quite complete. Compare your answer with the teacher's explanation below.";
  }

  return { isCorrect, accuracyPercent, feedback };
}

function normalizeRecord(r: any): QotdRecord {
  return {
    id: String(r.id),
    question_text: String(r.question_text || ""),
    options: Array.isArray(r.options) ? r.options : null,
    correct_answer: String(r.correct_answer || ""),
    explanation: r.explanation ? String(r.explanation) : null,
    subject: String(r.subject || "General"),
    class_level: Number(r.class_level) || 10,
    scheduled_date: String(r.scheduled_date || getTodayDateString()),
    scheduled_time: r.scheduled_time ? String(r.scheduled_time) : null,
    teacher_id: String(r.teacher_id || ""),
    is_active: r.is_active !== false,
    created_at: String(r.created_at || new Date().toISOString()),
    updated_at: String(r.updated_at || new Date().toISOString()),
  };
}

function sanitizeForStudent(r: QotdRecord) {
  const { correct_answer, explanation, ...safe } = r;
  return {
    ...safe,
    hasExplanation: Boolean(explanation && explanation.trim()),
  };
}
