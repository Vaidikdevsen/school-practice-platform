import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getSupabaseAdmin, HttpError, supabaseIsConfigured } from "../config/supabaseAdmin";
import { serverCache } from "../lib/serverCache";
import {
  chapterName as sampleChapterName,
  questionById as sampleQuestionById,
  questions as sampleQuestions,
  subjectById as sampleSubjectById,
  subjects as sampleSubjects,
  tests as sampleTests,
} from "../data/content";
import type {
  Attempt,
  Question,
  QuestionResult,
  ScoreResult,
  Test,
  TopicResult,
} from "../lib/types";

export const MIN_MOCK_QUESTIONS = 1;
export const MAX_MOCK_QUESTIONS = 15;
export const MIN_MOCK_DURATION_MINUTES = 1;
export const MAX_MOCK_DURATION_MINUTES = 30;
export const MIN_MCQ_OPTIONS = 2;
export const MAX_MCQ_OPTIONS = 4;

const STOPWORDS = new Set([
  "a", "an", "the", "is", "are", "was", "were", "be", "been", "being",
  "have", "has", "had", "do", "does", "did", "will", "would", "shall",
  "should", "may", "might", "must", "can", "could", "of", "in", "to",
  "for", "with", "on", "at", "from", "by", "about", "as", "into", "like",
  "through", "after", "over", "between", "out", "against", "during",
  "without", "before", "under", "around", "among", "and", "or", "but",
  "if", "while", "because", "so", "than", "too", "very", "just", "that",
  "this", "these", "those", "it", "its", "they", "their", "them", "we",
  "our", "you", "your", "he", "she", "his", "her", "which", "who", "whom",
  "what", "when", "where", "why", "how", "also", "such", "then", "there",
]);

const NEGATION_WORDS = new Set([
  "not", "no", "never", "neither", "nor", "none", "cannot", "cant",
  "dont", "doesnt", "didnt", "isnt", "arent", "wasnt", "werent", "without",
]);

const normalise = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

function stemWord(word: string): string {
  const w = word.toLowerCase().trim();
  if (w.length <= 3) return w;
  if (w.endsWith("ies") && w.length > 4) return w.slice(0, -3) + "y";
  if (w.endsWith("ing") && w.length > 5) return w.slice(0, -3);
  if (w.endsWith("ed") && w.length > 4) return w.slice(0, -2);
  if (w.endsWith("es") && w.length > 4) return w.slice(0, -2);
  if (w.endsWith("s") && !w.endsWith("ss") && w.length > 3) return w.slice(0, -1);
  return w;
}

export function extractKeywordsFromAnswer(sampleAnswer: string): string[] {
  const words = normalise(sampleAnswer)
    .split(" ")
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w) && !NEGATION_WORDS.has(w));
  const unique: string[] = [];
  for (const w of words) {
    if (!unique.includes(w)) unique.push(w);
    if (unique.length >= 8) break;
  }
  return unique;
}

export function matchesKeywords(answer: string, keywords: string[]): boolean {
  const text = normalise(answer);
  return text.length > 0 && keywords.length > 0 && keywords.every((k) => text.includes(normalise(k)));
}

export type SubjectiveEvaluation = {
  earnedMarks: number;
  accuracyPercent: number;
  correct: boolean;
  partial: boolean;
  feedback: string;
};

function hasNegationConflict(studentNorm: string, expectedNorm: string): boolean {
  const studentTokens = studentNorm.split(" ").filter(Boolean);
  const expectedTokens = expectedNorm.split(" ").filter(Boolean);
  const studentNegCount = studentTokens.filter((t) => NEGATION_WORDS.has(t)).length;
  const expectedNegCount = expectedTokens.filter((t) => NEGATION_WORDS.has(t)).length;
  return (studentNegCount % 2) !== (expectedNegCount % 2);
}

function roundToMarkStep(rawMarks: number, maxMarks: number): number {
  if (rawMarks <= 0 || maxMarks <= 0) return 0;
  if (rawMarks >= maxMarks) return maxMarks;
  const step = maxMarks <= 1 ? 0.25 : 0.5;
  const rounded = Math.round(rawMarks / step) * step;
  return Math.min(maxMarks, Math.max(0, Math.round(rounded * 100) / 100));
}

/**
 * Deterministic semantic & keyword analyzer that evaluates how much of the teacher's
 * reference answer the student got right and awards proportional marks (including partial credit).
 */
export function evaluateSubjectiveHeuristic(
  studentAnswer: string,
  expectedAnswer: string,
  keywords: string[] = [],
  maxMarks: number = 2
): SubjectiveEvaluation {
  const studentNorm = normalise(studentAnswer);
  const expectedNorm = normalise(expectedAnswer);

  if (!studentNorm) {
    return {
      earnedMarks: 0,
      accuracyPercent: 0,
      correct: false,
      partial: false,
      feedback: "No answer submitted.",
    };
  }

  const negationMismatch = expectedNorm.length > 0 && hasNegationConflict(studentNorm, expectedNorm);

  // 1. Exact or full phrase match without negation conflict
  if (
    !negationMismatch &&
    expectedNorm.length > 0 &&
    (studentNorm === expectedNorm || studentNorm.includes(expectedNorm))
  ) {
    return {
      earnedMarks: maxMarks,
      accuracyPercent: 100,
      correct: true,
      partial: false,
      feedback: `AI Evaluation (100% accuracy): Full marks (${maxMarks}/${maxMarks}) awarded. Your answer covers all key points of the reference answer.`,
    };
  }

  // 2. Full keyword match check (preserves full marks when all required keywords match without contradiction)
  if (!negationMismatch && keywords.length > 0 && matchesKeywords(studentAnswer, keywords)) {
    return {
      earnedMarks: maxMarks,
      accuracyPercent: 100,
      correct: true,
      partial: false,
      feedback: `AI Evaluation (100% accuracy): Full marks (${maxMarks}/${maxMarks}) awarded for covering all required key concepts.`,
    };
  }

  // 3. Partial & proportional concept coverage analysis
  const studentWords = studentNorm.split(" ").filter(Boolean);
  const studentStems = new Set(studentWords.map(stemWord));

  // Extract meaningful tokens from expectedAnswer
  const expectedContentWords = expectedNorm
    .split(" ")
    .filter((w) => (w.length >= 2 && !STOPWORDS.has(w) && !NEGATION_WORDS.has(w)) || /^\d+$/.test(w));
  const uniqueExpectedStems = [...new Set(expectedContentWords.map(stemWord))];

  let tokenRatio = 0;
  if (uniqueExpectedStems.length > 0) {
    const matchedStems = uniqueExpectedStems.filter(
      (stem) => studentStems.has(stem) || studentNorm.includes(stem)
    );
    tokenRatio = matchedStems.length / uniqueExpectedStems.length;
  }

  let keywordRatio = 0;
  if (keywords.length > 0) {
    let kwHits = 0;
    for (const kw of keywords) {
      const kwNorm = normalise(kw);
      if (!kwNorm) continue;
      if (studentNorm.includes(kwNorm)) {
        kwHits += 1;
      } else {
        const kwParts = kwNorm.split(" ").filter((w) => !STOPWORDS.has(w));
        if (kwParts.length > 0) {
          const partHits = kwParts.filter((p) => studentStems.has(stemWord(p)) || studentNorm.includes(p)).length;
          if (partHits === kwParts.length || (kwParts.length >= 3 && partHits >= 2)) {
            kwHits += partHits / kwParts.length;
          }
        }
      }
    }
    keywordRatio = kwHits / keywords.length;
  }

  // Combine token coverage and keyword coverage
  let combinedRatio = 0;
  if (uniqueExpectedStems.length > 0 && keywords.length > 0) {
    combinedRatio = keywordRatio > 0 ? Math.max(tokenRatio, keywordRatio * 0.65 + tokenRatio * 0.35) : tokenRatio * 0.5;
  } else if (uniqueExpectedStems.length > 0) {
    combinedRatio = tokenRatio;
  } else if (keywords.length > 0) {
    combinedRatio = keywordRatio;
  }

  // Penalize if the student negated the core statement opposite to the teacher's reference answer
  if (negationMismatch) {
    combinedRatio = Math.min(combinedRatio * 0.25, 0.25);
  }

  const accuracyPercent = Math.min(100, Math.max(0, Math.round(combinedRatio * 100)));

  if (combinedRatio >= 0.8) {
    return {
      earnedMarks: maxMarks,
      accuracyPercent: Math.max(accuracyPercent, 85),
      correct: true,
      partial: false,
      feedback: `AI Evaluation (${Math.max(accuracyPercent, 85)}% accuracy): Full marks (${maxMarks}/${maxMarks}) awarded. Your answer accurately captures the expected concepts.`,
    };
  }

  if (combinedRatio < 0.2) {
    return {
      earnedMarks: 0,
      accuracyPercent,
      correct: false,
      partial: false,
      feedback: negationMismatch
        ? `AI Evaluation (0/${maxMarks} marks): Your answer contradicts the reference answer.`
        : `AI Evaluation (${accuracyPercent}% accuracy): 0/${maxMarks} marks. Key concepts from the reference answer were missing.`,
    };
  }

  // Partial credit between 0.2 and 0.8
  const step = maxMarks <= 1 ? 0.25 : 0.5;
  let earned = roundToMarkStep(combinedRatio * maxMarks, maxMarks);
  if (earned <= 0) earned = step;
  if (earned >= maxMarks && maxMarks > step) earned = Math.round((maxMarks - step) * 100) / 100;

  return {
    earnedMarks: earned,
    accuracyPercent,
    correct: earned >= maxMarks,
    partial: earned > 0 && earned < maxMarks,
    feedback: `AI Evaluation (${accuracyPercent}% accuracy): Awarded ${earned}/${maxMarks} marks for partially covering the expected answer.`,
  };
}

const CANDIDATE_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-flash-lite-latest",
  "gemini-flash-latest",
];

/**
 * Uses Google Gemini AI (when GEMINI_API_KEY / AI_API_KEY is configured) to evaluate
 * how much of the student's subjective answer is correct and award proportional marks.
 * Automatically falls back to `evaluateSubjectiveHeuristic` when offline or unconfigured.
 */
export async function evaluateSubjectiveAnswerWithAI(params: {
  questionText: string;
  studentAnswer: string;
  expectedAnswer: string;
  keywords?: string[];
  maxMarks: number;
  classLevel?: 10 | 12;
}): Promise<SubjectiveEvaluation> {
  const { questionText, studentAnswer, expectedAnswer, keywords = [], maxMarks, classLevel = 10 } = params;

  if (!studentAnswer || !studentAnswer.trim()) {
    return {
      earnedMarks: 0,
      accuracyPercent: 0,
      correct: false,
      partial: false,
      feedback: "No answer submitted.",
    };
  }

  const isValidGeminiKey = (k: string) => k.length >= 20 && !/^gemini-/i.test(k);
  const apiKey = (process.env.GEMINI_API_KEY || process.env.AI_API_KEY || "").trim();
  if (isValidGeminiKey(apiKey)) {
    const preferredModel = (process.env.GEMINI_MODEL || process.env.PRIMARY_GEMINI_MODEL || "").trim();
    const modelsToTry = [preferredModel, ...CANDIDATE_MODELS].filter(
      (m, i, arr) => m && arr.indexOf(m) === i
    );

    const systemPrompt = [
      `You are a fair, accurate CBSE Class ${classLevel} board exam evaluator.`,
      "Your job is to evaluate a student's subjective answer against the teacher's reference answer and award marks according to how much of the student's answer is correct.",
      "Rules:",
      `1. Maximum marks for this question: ${maxMarks}.`,
      "2. Award full marks if the student's answer conveys the complete correct meaning/formula/concept, even if phrased in their own words.",
      "3. Award proportional partial marks (e.g. in steps of 0.5 or 0.25) if the student's answer is partially correct or covers some of the required points.",
      "4. Award 0 marks if the student's answer is completely wrong, contradictory, or unrelated.",
      "5. Respond ONLY with a valid JSON object matching this exact schema:",
      '{"earnedMarks": number, "accuracyPercent": number, "feedback": "string"}',
    ].join("\n");

    const userPrompt = [
      `Question: ${questionText}`,
      `Teacher's Reference Answer: ${expectedAnswer}`,
      keywords.length > 0 ? `Key Concepts: ${keywords.join(", ")}` : "",
      `Maximum Marks: ${maxMarks}`,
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
              maxOutputTokens: 300,
              responseMimeType: "application/json",
            },
          }),
          signal: AbortSignal.timeout(10_000),
        });

        if (!res.ok) continue;

        const data: any = await res.json();
        const rawText: string = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? "";
        if (!rawText) continue;

        const cleaned = rawText.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
        const parsed = JSON.parse(cleaned);
        if (typeof parsed.earnedMarks === "number" && !Number.isNaN(parsed.earnedMarks)) {
          const earned = roundToMarkStep(parsed.earnedMarks, maxMarks);
          const accuracyPercent =
            typeof parsed.accuracyPercent === "number" && !Number.isNaN(parsed.accuracyPercent)
              ? Math.min(100, Math.max(0, Math.round(parsed.accuracyPercent)))
              : Math.round((earned / Math.max(maxMarks, 1)) * 100);
          const feedbackText =
            typeof parsed.feedback === "string" && parsed.feedback.trim()
              ? `AI Evaluation (${accuracyPercent}% accuracy, ${earned}/${maxMarks} marks): ${parsed.feedback.trim()}`
              : `AI Evaluation (${accuracyPercent}% accuracy): Awarded ${earned}/${maxMarks} marks.`;

          return {
            earnedMarks: earned,
            accuracyPercent,
            correct: earned >= maxMarks,
            partial: earned > 0 && earned < maxMarks,
            feedback: feedbackText,
          };
        }
      } catch (err: any) {
        console.warn(`AI grading with model ${model} failed:`, err?.message);
      }
    }
  }

  return evaluateSubjectiveHeuristic(studentAnswer, expectedAnswer, keywords, maxMarks);
}

// ============================================================================
// Local / In-Memory Fallback Store for Teacher-Uploaded Mock Tests
// ============================================================================
type StoredCustomBundle = {
  tests: Test[];
  questions: Question[];
  answerKeys: Record<string, AnswerKeyRecord>;
};

const CUSTOM_STORE_PATH = path.join(process.cwd(), ".data", "custom-mocks.json");
let memoryStore: StoredCustomBundle | null = null;

function loadCustomStore(): StoredCustomBundle {
  if (memoryStore) return memoryStore;
  try {
    if (fs.existsSync(CUSTOM_STORE_PATH)) {
      const raw = fs.readFileSync(CUSTOM_STORE_PATH, "utf8");
      const parsed = JSON.parse(raw) as StoredCustomBundle;
      if (parsed && Array.isArray(parsed.tests) && Array.isArray(parsed.questions)) {
        memoryStore = {
          tests: parsed.tests,
          questions: parsed.questions,
          answerKeys: parsed.answerKeys ?? {},
        };
        return memoryStore;
      }
    }
  } catch {
    // ignore fs read errors
  }
  memoryStore = { tests: [], questions: [], answerKeys: {} };
  return memoryStore;
}

function saveCustomStore(store: StoredCustomBundle) {
  memoryStore = store;
  try {
    if (store.tests.length === 0 && store.questions.length === 0 && Object.keys(store.answerKeys).length === 0) {
      if (fs.existsSync(CUSTOM_STORE_PATH)) {
        fs.unlinkSync(CUSTOM_STORE_PATH);
      }
      return;
    }
    fs.mkdirSync(path.dirname(CUSTOM_STORE_PATH), { recursive: true });
    fs.writeFileSync(CUSTOM_STORE_PATH, JSON.stringify(store, null, 2), "utf8");
  } catch (err) {
    console.warn("[mockService] Failed to update local mock store:", err);
  }
}

function removePersistedMock(testId: string, questionIds: string[]) {
  const store = loadCustomStore();
  const persistedQuestionIds = new Set(questionIds);
  store.tests = store.tests.filter((test) => test.id !== testId);
  store.questions = store.questions.filter((question) => !persistedQuestionIds.has(question.id));
  for (const questionId of persistedQuestionIds) {
    delete store.answerKeys[questionId];
  }
  saveCustomStore(store);
}

function findQuestionAnywhere(qId: string): Question | undefined {
  const store = loadCustomStore();
  return store.questions.find((q) => q.id === qId) ?? sampleQuestionById(qId);
}

function findAnswerKeyAnywhere(qId: string): AnswerKeyRecord | undefined {
  const store = loadCustomStore();
  if (store.answerKeys[qId]) return store.answerKeys[qId];
  const sq = sampleQuestionById(qId);
  if (!sq) return undefined;
  return {
    questionId: sq.id,
    correctOptionIndex: typeof sq.correctOptionIndex === "number" ? sq.correctOptionIndex : null,
    keywords: sq.keywords ?? [],
    sampleAnswer: sq.sampleAnswer ?? null,
    explanation: sq.explanation ?? null,
  };
}

function stripAnswerKey(q: Question): Question {
  return {
    id: q.id,
    classLevel: q.classLevel,
    subjectId: q.subjectId,
    chapterId: q.chapterId,
    chapterName: q.chapterName ?? sampleChapterName(q.chapterId),
    type: q.type,
    text: q.text,
    marks: q.marks,
    options: q.options ?? [],
    sourceYear: q.sourceYear,
    sourceLabel: q.sourceLabel,
  };
}

export type CreateMockQuestionInput = {
  type: "mcq" | "short-answer" | "subjective";
  text: string;
  marks?: number;
  chapterId?: string;
  options?: string[];
  correctOptionIndex?: number;
  sampleAnswer?: string;
  explanation?: string;
};

export type CreateMockInput = {
  title: string;
  classLevel: 10 | 12;
  subjectId?: string;
  chapterId?: string;
  durationMinutes: number;
  questions: CreateMockQuestionInput[];
};

export function validateCreateMockInput(
  input: any
): { ok: true; value: CreateMockInput } | { ok: false; error: string } {
  if (!input || typeof input !== "object") {
    return { ok: false, error: "Invalid mock test payload." };
  }

  // Strictly by class (10 or 12), no section scoping
  if (input.section !== undefined && input.section !== null && String(input.section).trim() !== "") {
    return {
      ok: false,
      error: "Mock tests are assigned to all students of the class; section option is not allowed.",
    };
  }

  const classNum = Number(input.classLevel);
  if (classNum !== 10 && classNum !== 12) {
    return { ok: false, error: "Class must be 10 or 12 (assigned to all students of the class)." };
  }
  const classLevel = classNum as 10 | 12;

  const title = typeof input.title === "string" ? input.title.trim() : "";
  if (title.length < 2) {
    return { ok: false, error: "Enter a title for the mock test (at least 2 characters)." };
  }
  if (title.length > 150) {
    return { ok: false, error: "Keep the mock test title under 150 characters." };
  }

  const durationNum = Number(input.durationMinutes);
  if (
    !Number.isFinite(durationNum) ||
    !Number.isInteger(durationNum) ||
    durationNum < MIN_MOCK_DURATION_MINUTES ||
    durationNum > MAX_MOCK_DURATION_MINUTES
  ) {
    return {
      ok: false,
      error: `Time allowed must be a whole number between ${MIN_MOCK_DURATION_MINUTES} and ${MAX_MOCK_DURATION_MINUTES} minutes.`,
    };
  }

  if (!Array.isArray(input.questions)) {
    return { ok: false, error: "Questions list is required." };
  }
  if (input.questions.length < MIN_MOCK_QUESTIONS) {
    return { ok: false, error: "Add at least 1 question to the mock test." };
  }
  if (input.questions.length > MAX_MOCK_QUESTIONS) {
    return {
      ok: false,
      error: `You can add at most ${MAX_MOCK_QUESTIONS} questions per mock test.`,
    };
  }

  const defaultSubjects = sampleSubjects.filter((s) => s.classLevel === classLevel);
  const rawSubjectId = typeof input.subjectId === "string" ? input.subjectId.trim() : "";
  const matchedSubject =
    defaultSubjects.find((s) => s.id === rawSubjectId) ??
    defaultSubjects.find((s) => s.name.toLowerCase() === rawSubjectId.toLowerCase()) ??
    defaultSubjects[0];
  const subjectId = matchedSubject?.id ?? (classLevel === 12 ? "maths-12" : "maths-10");
  const defaultChapterId =
    (typeof input.chapterId === "string" && input.chapterId.trim()) ||
    matchedSubject?.chapters?.[0]?.id ||
    (classLevel === 12 ? "relations-functions" : "linear-equations");

  const validatedQuestions: CreateMockQuestionInput[] = [];

  for (let i = 0; i < input.questions.length; i++) {
    const q = input.questions[i];
    const qLabel = `Question ${i + 1}`;
    if (!q || typeof q !== "object") {
      return { ok: false, error: `${qLabel} is invalid.` };
    }

    const rawType = typeof q.type === "string" ? q.type.trim().toLowerCase() : "";
    if (rawType !== "mcq" && rawType !== "short-answer" && rawType !== "subjective") {
      return { ok: false, error: `${qLabel}: Type must be MCQ or Subjective.` };
    }
    const normalizedType: "mcq" | "short-answer" = rawType === "mcq" ? "mcq" : "short-answer";

    const text = typeof q.text === "string" ? q.text.trim() : "";
    if (text.length < 2) {
      return { ok: false, error: `${qLabel}: Please enter the question text.` };
    }

    const rawMarks = q.marks !== undefined ? Number(q.marks) : normalizedType === "mcq" ? 1 : 2;
    if (!Number.isFinite(rawMarks) || rawMarks < 1 || rawMarks > 20) {
      return { ok: false, error: `${qLabel}: Marks must be between 1 and 20.` };
    }
    const marks = Math.round(rawMarks);

    const chapterId =
      typeof q.chapterId === "string" && q.chapterId.trim() ? q.chapterId.trim() : defaultChapterId;
    const explanation =
      typeof q.explanation === "string" && q.explanation.trim() ? q.explanation.trim() : undefined;

    if (normalizedType === "mcq") {
      if (!Array.isArray(q.options)) {
        return { ok: false, error: `${qLabel} (MCQ): Options array is required.` };
      }
      if (q.options.length < MIN_MCQ_OPTIONS || q.options.length > MAX_MCQ_OPTIONS) {
        return {
          ok: false,
          error: `${qLabel} (MCQ): Must have between ${MIN_MCQ_OPTIONS} and ${MAX_MCQ_OPTIONS} options.`,
        };
      }
      const options = q.options.map((o: unknown) => (typeof o === "string" ? o.trim() : String(o ?? "").trim()));
      if (options.some((o: string) => o.length === 0)) {
        return { ok: false, error: `${qLabel} (MCQ): Every option must have text.` };
      }

      const correctIdx = Number(q.correctOptionIndex);
      if (!Number.isInteger(correctIdx) || correctIdx < 0 || correctIdx >= options.length) {
        return {
          ok: false,
          error: `${qLabel} (MCQ): Select a valid correct option (1 to ${options.length}).`,
        };
      }

      validatedQuestions.push({
        type: "mcq",
        text,
        marks,
        chapterId,
        options,
        correctOptionIndex: correctIdx,
        explanation,
      });
    } else {
      const sampleAnswer =
        typeof q.sampleAnswer === "string"
          ? q.sampleAnswer.trim()
          : typeof q.answer === "string"
          ? q.answer.trim()
          : "";
      if (sampleAnswer.length < 1) {
        return {
          ok: false,
          error: `${qLabel} (Subjective): Please type the expected reference answer for AI grading.`,
        };
      }

      validatedQuestions.push({
        type: "short-answer",
        text,
        marks,
        chapterId,
        options: [],
        sampleAnswer,
        explanation,
      });
    }
  }

  return {
    ok: true,
    value: {
      title,
      classLevel,
      subjectId,
      chapterId: defaultChapterId,
      durationMinutes: durationNum,
      questions: validatedQuestions,
    },
  };
}

/**
 * Creates and publishes a teacher-uploaded mock test for all students of a class (10 or 12).
 * Persists to Supabase when configured and keeps a local copy only as a fallback.
 */
export async function createMockTest(rawInput: any): Promise<Test> {
  const parsed = validateCreateMockInput(rawInput);
  if (!parsed.ok) {
    throw new HttpError(400, parsed.error);
  }
  const input = parsed.value;
  const testId = randomUUID();
  const createdAt = new Date().toISOString();

  const builtQuestions: Question[] = [];
  const builtAnswerKeys: Record<string, AnswerKeyRecord> = {};

  for (const qInput of input.questions) {
    const qId = randomUUID();
    const isMcq = qInput.type === "mcq";
    const chId = qInput.chapterId || input.chapterId || "linear-equations";
    const kw = !isMcq && qInput.sampleAnswer ? extractKeywordsFromAnswer(qInput.sampleAnswer) : [];

    const qObj: Question = {
      id: qId,
      classLevel: input.classLevel,
      subjectId: input.subjectId!,
      chapterId: chId,
      chapterName: sampleChapterName(chId),
      type: isMcq ? "mcq" : "short-answer",
      text: qInput.text,
      marks: qInput.marks ?? (isMcq ? 1 : 2),
      options: isMcq ? (qInput.options ?? []) : [],
      correctOptionIndex: isMcq ? qInput.correctOptionIndex : undefined,
      keywords: kw,
      sampleAnswer: !isMcq ? qInput.sampleAnswer : undefined,
      explanation: qInput.explanation,
      sourceLabel: "sample",
    };

    builtQuestions.push(qObj);
    builtAnswerKeys[qId] = {
      questionId: qId,
      correctOptionIndex: isMcq ? (qInput.correctOptionIndex ?? 0) : null,
      keywords: kw,
      sampleAnswer: !isMcq ? (qInput.sampleAnswer ?? null) : null,
      explanation: qInput.explanation ?? null,
    };
  }

  const totalMarks = builtQuestions.reduce((sum, q) => sum + q.marks, 0);
  const publicQuestions = builtQuestions.map(stripAnswerKey);

  const createdTest: Test = {
    id: testId,
    title: input.title,
    classLevel: input.classLevel,
    subjectId: input.subjectId!,
    subjectName: sampleSubjectById(input.subjectId!)?.name ?? input.subjectId!,
    type: "mock",
    durationMinutes: input.durationMinutes,
    questionIds: builtQuestions.map((q) => q.id),
    totalMarks,
    questions: publicQuestions,
    isCustom: true,
    createdAt,
  };

  if (supabaseIsConfigured) {
    const db = getSupabaseAdmin();
    const subjectMeta = sampleSubjectById(input.subjectId!);
    if (subjectMeta) {
      await db
        .from("subjects")
        .upsert({ id: subjectMeta.id, class_level: subjectMeta.classLevel, name: subjectMeta.name });
      if (subjectMeta.chapters.length > 0) {
        await db.from("chapters").upsert(
          subjectMeta.chapters.map((c, idx) => ({
            id: c.id,
            subject_id: subjectMeta.id,
            name: c.name,
            display_order: idx + 1,
          }))
        );
      }
    }

    const { error: tErr } = await db.from("tests").insert({
      id: testId,
      title: input.title,
      class_level: input.classLevel,
      subject_id: input.subjectId!,
      type: "mock",
      duration_minutes: input.durationMinutes,
      is_published: true,
      created_at: createdAt,
    });
    if (tErr) throw new HttpError(500, `Could not save mock test: ${tErr.message}`);

    const { error: qErr } = await db.from("questions").insert(
      builtQuestions.map((q) => ({
        id: q.id,
        class_level: q.classLevel,
        subject_id: q.subjectId,
        chapter_id: q.chapterId,
        type: q.type,
        text: q.text,
        marks: q.marks,
        options: q.options ?? [],
        source_label: "sample",
      }))
    );
    if (qErr) throw new HttpError(500, `Could not save questions: ${qErr.message}`);

    const { error: ansErr } = await db.from("question_answers").insert(
      builtQuestions.map((q) => {
        const ak = builtAnswerKeys[q.id];
        return {
          question_id: q.id,
          correct_option_index: ak.correctOptionIndex,
          keywords: ak.keywords,
          sample_answer: ak.sampleAnswer,
          explanation: ak.explanation,
        };
      })
    );
    if (ansErr) throw new HttpError(500, `Could not save answer keys: ${ansErr.message}`);

    const { error: tqErr } = await db.from("test_questions").insert(
      builtQuestions.map((q, idx) => ({
        test_id: testId,
        question_id: q.id,
        question_order: idx + 1,
      }))
    );
    if (tqErr) throw new HttpError(500, `Could not link questions to test: ${tqErr.message}`);
  } else {
    // Offline/unconfigured mode only: persist to .data/custom-mocks.json
    const store = loadCustomStore();
    store.tests.unshift(createdTest);
    store.questions.push(...builtQuestions);
    Object.assign(store.answerKeys, builtAnswerKeys);
    saveCustomStore(store);
  }

  serverCache.invalidateByTags("mocks", "storage", "curriculum");
  return createdTest;
}

/**
 * Deletes a teacher-uploaded mock test by ID.
 */
export async function deleteMockTest(testId: string): Promise<{ ok: true }> {
  const trimmed = testId.trim();
  if (!trimmed) throw new HttpError(400, "Test ID is required.");

  if (supabaseIsConfigured) {
    const db = getSupabaseAdmin();
    const { error } = await db.from("tests").delete().eq("id", trimmed);
    if (error) throw new HttpError(500, error.message);
  } else {
    const store = loadCustomStore();
    const existingIdx = store.tests.findIndex((t) => t.id === trimmed);
    if (existingIdx !== -1) {
      const removed = store.tests[existingIdx];
      store.tests.splice(existingIdx, 1);
      const qIdSet = new Set(removed.questionIds);
      store.questions = store.questions.filter((q) => !qIdSet.has(q.id));
      for (const qId of qIdSet) {
        delete store.answerKeys[qId];
      }
      saveCustomStore(store);
    }
  }

  serverCache.invalidateByTags("mocks", "storage");
  return { ok: true };
}

/** List published tests (with questions stripped of answer keys). Falls back to sample + custom tests when Supabase is not configured. */
export async function listTests(filters?: {
  classLevel?: 10 | 12;
  type?: "mock" | "revision";
  subjectId?: string;
}): Promise<Test[]> {
  // Server loads and joins the entire published tests dataset once into Server RAM,
  // and performs all filtering in Node.js CPU so filter variations never hit the database.
  const allTests = await serverCache.getOrFetch<Test[]>(
    "mocks:dataset:all",
    async () => listTestsUncached(),
    { ttlMs: 180_000, staleWhileRevalidateMs: 600_000, tags: ["mocks", "storage"] }
  );

  return allTests
    .filter((t) => !filters?.classLevel || t.classLevel === filters.classLevel)
    .filter((t) => !filters?.type || t.type === filters.type)
    .filter((t) => !filters?.subjectId || t.subjectId === filters.subjectId)
    .map(({ questions: _omitQuestions, ...metadataOnly }) => metadataOnly);
}

async function listTestsUncached(filters?: {
  classLevel?: 10 | 12;
  type?: "mock" | "revision";
  subjectId?: string;
}): Promise<Test[]> {
  if (!supabaseIsConfigured) {
    const store = loadCustomStore();
    const allTests = [...store.tests, ...sampleTests];
    const seen = new Set<string>();
    return allTests
      .filter((t) => {
        if (seen.has(t.id)) return false;
        seen.add(t.id);
        return true;
      })
      .filter((t) => !filters?.classLevel || t.classLevel === filters.classLevel)
      .filter((t) => !filters?.type || t.type === filters.type)
      .filter((t) => !filters?.subjectId || t.subjectId === filters.subjectId)
      .map((t) => {
        const qs = t.questionIds
          .map((id) => findQuestionAnywhere(id))
          .filter((q): q is NonNullable<typeof q> => Boolean(q))
          .map(stripAnswerKey);
        return {
          ...t,
          subjectName: sampleSubjectById(t.subjectId)?.name ?? t.subjectId,
          totalMarks: qs.reduce((sum, q) => sum + q.marks, 0),
          questions: qs,
        };
      });
  }

  const db = getSupabaseAdmin();
  let query = db
    .from("tests")
    .select("id, title, class_level, subject_id, type, duration_minutes, is_published, created_at")
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  if (filters?.classLevel !== undefined) query = query.eq("class_level", filters.classLevel);
  if (filters?.type !== undefined) query = query.eq("type", filters.type);
  if (filters?.subjectId !== undefined) query = query.eq("subject_id", filters.subjectId);

  const { data: testRows, error: testErr } = await query;
  if (testErr) throw testErr;
  const rows = testRows ?? [];
  if (rows.length === 0) return [];

  const testIds = rows.map((t) => String(t.id));
  const { data: tqRows, error: tqErr } = await db
    .from("test_questions")
    .select("test_id, question_id, question_order")
    .in("test_id", testIds)
    .order("question_order", { ascending: true });
  if (tqErr) throw tqErr;

  const questionIds = [
    ...new Set((tqRows ?? []).map((r) => String(r.question_id))),
  ];
  const qById = new Map<string, Question>();

  if (questionIds.length > 0) {
    const { data: qRows, error: qErr } = await db
      .from("questions")
      .select(
        "id, class_level, subject_id, chapter_id, type, text, marks, options, source_year, source_label"
      )
      .in("id", questionIds);
    if (qErr) throw qErr;

    const { data: chapRows } = await db.from("chapters").select("id, name");
    const chapMap = new Map<string, string>(
      (chapRows ?? []).map((c) => [String(c.id), String(c.name)])
    );

    for (const r of qRows ?? []) {
      const id = String(r.id);
      const chapterId = String(r.chapter_id);
      qById.set(id, {
        id,
        classLevel: (Number(r.class_level) === 12 ? 12 : 10) as 10 | 12,
        subjectId: String(r.subject_id),
        chapterId,
        chapterName: chapMap.get(chapterId) ?? sampleChapterName(chapterId),
        type: r.type === "short-answer" ? "short-answer" : "mcq",
        text: String(r.text),
        marks: Number(r.marks ?? 1),
        options: Array.isArray(r.options) ? r.options.map(String) : [],
        sourceYear: typeof r.source_year === "number" ? r.source_year : undefined,
        sourceLabel: r.source_label === "verified-pyq" ? "verified-pyq" : "sample",
      });
    }
  }

  return rows.map((row) => {
    const tId = String(row.id);
    const orderedIds = (tqRows ?? [])
      .filter((r) => String(r.test_id) === tId)
      .sort((a, b) => Number(a.question_order) - Number(b.question_order))
      .map((r) => String(r.question_id));

    const questions: Question[] = orderedIds
      .map((id) => qById.get(id))
      .filter((q): q is NonNullable<typeof q> => Boolean(q));
    const totalMarks = questions.reduce((sum, q) => sum + q.marks, 0);

    return {
      id: tId,
      title: String(row.title),
      classLevel: (Number(row.class_level) === 12 ? 12 : 10) as 10 | 12,
      subjectId: String(row.subject_id),
      subjectName: sampleSubjectById(String(row.subject_id))?.name ?? String(row.subject_id),
      type: row.type === "revision" ? "revision" : "mock",
      durationMinutes: Number(row.duration_minutes ?? 60),
      questionIds: questions.map((q) => q.id),
      totalMarks,
      questions,
      createdAt: row.created_at ? String(row.created_at) : undefined,
    };
  });
}

/** Fetch a single test by ID with its ordered questions (without answer keys). */
export async function getTestById(testId: string): Promise<Test> {
  // Check if the test is already in the server's pre-warmed dataset in RAM
  const allCached = serverCache.getEntry<Test[]>("mocks:dataset:all")?.value;
  const fromDataset = allCached?.find((t) => t.id === testId);
  if (fromDataset && fromDataset.questions && fromDataset.questions.length > 0) {
    return fromDataset;
  }

  return serverCache.getOrFetch<Test>(
    `mocks:id:${testId}`,
    async () => getTestByIdUncached(testId),
    { ttlMs: 180_000, staleWhileRevalidateMs: 600_000, tags: ["mocks", `mock:${testId}`] }
  );
}

async function getTestByIdUncached(testId: string): Promise<Test> {
  const store = loadCustomStore();
  const customMatch = store.tests.find((t) => t.id === testId);

  if (!supabaseIsConfigured) {
    const found = customMatch ?? sampleTests.find((t) => t.id === testId);
    if (!found) throw new HttpError(404, "Test not found.");
    const questions: Question[] = found.questionIds
      .map((id) => findQuestionAnywhere(id))
      .filter((q): q is NonNullable<typeof q> => Boolean(q))
      .map(stripAnswerKey);
    return {
      ...found,
      subjectName: sampleSubjectById(found.subjectId)?.name ?? found.subjectId,
      totalMarks: questions.reduce((sum, q) => sum + q.marks, 0),
      questions,
    };
  }

  const db = getSupabaseAdmin();
  const { data: row, error: testErr } = await db
    .from("tests")
    .select("id, title, class_level, subject_id, type, duration_minutes, is_published, created_at")
    .eq("id", testId)
    .eq("is_published", true)
    .maybeSingle();

  if (testErr) throw testErr;
  if (!row) {
    if (customMatch) {
      const questions: Question[] = customMatch.questionIds
        .map((id) => findQuestionAnywhere(id))
        .filter((q): q is NonNullable<typeof q> => Boolean(q))
        .map(stripAnswerKey);
      return {
        ...customMatch,
        subjectName: sampleSubjectById(customMatch.subjectId)?.name ?? customMatch.subjectId,
        totalMarks: questions.reduce((sum, q) => sum + q.marks, 0),
        questions,
      };
    }
    throw new HttpError(404, "Test not found.");
  }

  const { data: tqRows, error: tqErr } = await db
    .from("test_questions")
    .select("question_id, question_order")
    .eq("test_id", testId)
    .order("question_order", { ascending: true });
  if (tqErr) throw tqErr;

  const orderedIds = (tqRows ?? []).map((r) => String(r.question_id));
  const qById = new Map<string, Question>();

  if (orderedIds.length > 0) {
    const { data: qRows, error: qErr } = await db
      .from("questions")
      .select(
        "id, class_level, subject_id, chapter_id, type, text, marks, options, source_year, source_label"
      )
      .in("id", orderedIds);
    if (qErr) throw qErr;

    const { data: chapRows } = await db.from("chapters").select("id, name");
    const chapMap = new Map<string, string>(
      (chapRows ?? []).map((c) => [String(c.id), String(c.name)])
    );

    for (const r of qRows ?? []) {
      const id = String(r.id);
      const chapterId = String(r.chapter_id);
      qById.set(id, {
        id,
        classLevel: (Number(r.class_level) === 12 ? 12 : 10) as 10 | 12,
        subjectId: String(r.subject_id),
        chapterId,
        chapterName: chapMap.get(chapterId) ?? sampleChapterName(chapterId),
        type: r.type === "short-answer" ? "short-answer" : "mcq",
        text: String(r.text),
        marks: Number(r.marks ?? 1),
        options: Array.isArray(r.options) ? r.options.map(String) : [],
        sourceYear: typeof r.source_year === "number" ? r.source_year : undefined,
        sourceLabel: r.source_label === "verified-pyq" ? "verified-pyq" : "sample",
      });
    }
  }

  const questions: Question[] = orderedIds
    .map((id) => qById.get(id))
    .filter((q): q is NonNullable<typeof q> => Boolean(q));
  const totalMarks = questions.reduce((sum, q) => sum + q.marks, 0);

  return {
    id: String(row.id),
    title: String(row.title),
    classLevel: (Number(row.class_level) === 12 ? 12 : 10) as 10 | 12,
    subjectId: String(row.subject_id),
    subjectName: sampleSubjectById(String(row.subject_id))?.name ?? String(row.subject_id),
    type: row.type === "revision" ? "revision" : "mock",
    durationMinutes: Number(row.duration_minutes ?? 60),
    questionIds: questions.map((q) => q.id),
    totalMarks,
    questions,
    createdAt: row.created_at ? String(row.created_at) : undefined,
  };
}

/**
 * Score and persist a student's test submission on the server so answer keys stay private,
 * using AI evaluation for subjective answers to award proportional marks.
 */
export async function submitTestAttempt(
  studentId: string,
  testId: string,
  answers: Record<string, string>,
  inlineCustomTest?: { test?: Test; questions?: Question[] }
): Promise<Attempt> {
  const hasAnyAnswer = Object.values(answers ?? {}).some((v) => String(v ?? "").trim().length > 0);
  if (!hasAnyAnswer) {
    throw new HttpError(400, "Please answer at least one question before submitting the test.");
  }
  const safeInlineCustomTest = supabaseIsConfigured ? undefined : inlineCustomTest;
  const store = loadCustomStore();
  const customTest = store.tests.find((t) => t.id === testId) ?? safeInlineCustomTest?.test;

  if (!supabaseIsConfigured || customTest) {
    // Check if the test is in Supabase first when supabaseIsConfigured is true
    let useLocal = !supabaseIsConfigured;
    if (supabaseIsConfigured && customTest) {
      const db = getSupabaseAdmin();
      const { data: row } = await db.from("tests").select("id").eq("id", testId).maybeSingle();
      if (!row) useLocal = true;
    }

    if (useLocal) {
      const targetTest = customTest ?? sampleTests.find((t) => t.id === testId);
      if (!targetTest) throw new HttpError(404, "Test not found.");

      const inlineQuestions = safeInlineCustomTest?.questions ?? targetTest.questions ?? [];
      const inlineQMap = new Map(inlineQuestions.map((q) => [q.id, q]));

      const orderedQIds =
        targetTest.questionIds && targetTest.questionIds.length > 0
          ? targetTest.questionIds
          : inlineQuestions.map((q) => q.id);

      const items: QuestionResult[] = [];
      for (const qId of orderedQIds) {
        const q = findQuestionAnywhere(qId) ?? inlineQMap.get(qId);
        if (!q) continue;
        const ansKey = findAnswerKeyAnywhere(qId);
        const rawGiven = answers[qId];
        const answered = rawGiven !== undefined && String(rawGiven).trim() !== "";
        const options = q.options ?? [];
        let correct = false;
        let partial = false;
        let earned = 0;
        let expected = "";
        let given = "";
        let aiFeedback: string | undefined;

        if (q.type === "mcq") {
          const correctIdx =
            typeof ansKey?.correctOptionIndex === "number"
              ? ansKey.correctOptionIndex
              : q.correctOptionIndex ?? -1;
          expected = options[correctIdx] ?? "";
          if (answered) {
            const asIdx = Number(rawGiven);
            if (!Number.isNaN(asIdx) && options[asIdx] !== undefined) {
              given = options[asIdx];
              correct = asIdx === correctIdx;
            } else {
              given = String(rawGiven).trim();
              correct = given === expected;
            }
            earned = correct ? q.marks : 0;
          }
        } else {
          expected = ansKey?.sampleAnswer ?? q.sampleAnswer ?? "";
          const kw = ansKey?.keywords ?? q.keywords ?? extractKeywordsFromAnswer(expected);
          if (answered) {
            given = String(rawGiven).trim();
            const evalRes = await evaluateSubjectiveAnswerWithAI({
              questionText: q.text,
              studentAnswer: given,
              expectedAnswer: expected,
              keywords: kw,
              maxMarks: q.marks,
              classLevel: q.classLevel,
            });
            earned = evalRes.earnedMarks;
            correct = evalRes.correct;
            partial = evalRes.partial;
            aiFeedback = evalRes.feedback;
          }
        }

        const baseExplanation = ansKey?.explanation ?? q.explanation;
        const combinedExplanation =
          aiFeedback && baseExplanation
            ? `${aiFeedback} — ${baseExplanation}`
            : aiFeedback ?? baseExplanation;

        items.push({
          questionId: q.id,
          text: q.text,
          chapterId: q.chapterId,
          chapterName: q.chapterName ?? sampleChapterName(q.chapterId),
          answered,
          correct,
          partial,
          earned,
          marks: q.marks,
          given,
          expected,
          explanation: combinedExplanation,
          aiFeedback,
          simulated: q.type === "short-answer",
        });
      }

      const earned = Math.round(items.reduce((sum, i) => sum + i.earned, 0) * 100) / 100;
      const total = items.reduce((sum, i) => sum + i.marks, 0);
      const byChapter = new Map<string, TopicResult>();
      for (const item of items) {
        const chId = item.chapterId ?? "general";
        const row = byChapter.get(chId) ?? {
          chapterId: chId,
          name: item.chapterName ?? sampleChapterName(chId),
          earned: 0,
          total: 0,
          percentage: 0,
        };
        row.earned = Math.round((row.earned + item.earned) * 100) / 100;
        row.total += item.marks;
        byChapter.set(chId, row);
      }
      const topics = [...byChapter.values()].map((t) => ({
        ...t,
        percentage: t.total === 0 ? 0 : Math.round((t.earned / t.total) * 100),
      }));

      const result: ScoreResult = {
        earned,
        total,
        percentage: total === 0 ? 0 : Math.round((earned / total) * 100),
        correct: items.filter((i) => i.correct || (i.partial ?? false)).length,
        incorrect: items.filter((i) => i.answered && !i.correct && !i.partial).length,
        unanswered: items.filter((i) => !i.answered).length,
        items,
        topics,
      };

      return {
        id: `a${Date.now()}`,
        testId,
        testTitle: targetTest.title,
        classLevel: targetTest.classLevel,
        answers,
        result,
        submittedAt: new Date().toISOString(),
      };
    }
  }

  const db = getSupabaseAdmin();
  const { data: testRow, error: testRowErr } = await db
    .from("tests")
    .select("id, title, class_level, is_published")
    .eq("id", testId)
    .eq("is_published", true)
    .maybeSingle();
  if (testRowErr) throw testRowErr;
  if (!testRow) throw new HttpError(404, "Test not found.");

  const { data: tqRows, error: tqErr } = await db
    .from("test_questions")
    .select("question_id, question_order")
    .eq("test_id", testId)
    .order("question_order", { ascending: true });
  if (tqErr) throw tqErr;
  const tqList = tqRows ?? [];
  if (tqList.length === 0) throw new HttpError(404, "Test questions not found.");

  const orderedQIds = tqList.map((r) => String(r.question_id));
  const { data: qRows, error: qErr } = await db
    .from("questions")
    .select("id, class_level, chapter_id, type, text, marks, options")
    .in("id", orderedQIds);
  if (qErr) throw qErr;

  const { data: ansRows, error: ansErr } = await db
    .from("question_answers")
    .select("question_id, correct_option_index, keywords, sample_answer, explanation")
    .in("question_id", orderedQIds);
  if (ansErr) throw ansErr;

  const { data: chapRows } = await db.from("chapters").select("id, name");
  const chapMap = new Map<string, string>(
    (chapRows ?? []).map((c) => [String(c.id), String(c.name)])
  );

  const qMap = new Map((qRows ?? []).map((q) => [String(q.id), q]));
  const aMap = new Map((ansRows ?? []).map((a) => [String(a.question_id), a]));

  const items: QuestionResult[] = [];
  for (const qId of orderedQIds) {
    const q = qMap.get(qId);
    if (!q) continue;
    const ans = aMap.get(qId);
    const options = Array.isArray(q.options) ? q.options.map(String) : [];
    const marks = Number(q.marks ?? 1);
    const chapterId = String(q.chapter_id);
    const chapterName = chapMap.get(chapterId) ?? sampleChapterName(chapterId);
    const rawGiven = answers[qId];
    const answered = rawGiven !== undefined && String(rawGiven).trim() !== "";

    let correct = false;
    let partial = false;
    let earned = 0;
    let expected = "";
    let given = "";
    let aiFeedback: string | undefined;

    if (q.type === "mcq") {
      const correctIdx = typeof ans?.correct_option_index === "number" ? ans.correct_option_index : -1;
      expected = options[correctIdx] ?? "";
      if (answered) {
        const asIdx = Number(rawGiven);
        if (!Number.isNaN(asIdx) && options[asIdx] !== undefined) {
          given = options[asIdx];
          correct = asIdx === correctIdx;
        } else {
          given = String(rawGiven).trim();
          correct = given === expected;
        }
        earned = correct ? marks : 0;
      }
    } else {
      expected = ans?.sample_answer ? String(ans.sample_answer) : "";
      const kw = Array.isArray(ans?.keywords)
        ? ans.keywords.map(String)
        : extractKeywordsFromAnswer(expected);
      if (answered) {
        given = String(rawGiven).trim();
        const evalRes = await evaluateSubjectiveAnswerWithAI({
          questionText: String(q.text),
          studentAnswer: given,
          expectedAnswer: expected,
          keywords: kw,
          maxMarks: marks,
          classLevel: Number(q.class_level) === 12 ? 12 : 10,
        });
        earned = evalRes.earnedMarks;
        correct = evalRes.correct;
        partial = evalRes.partial;
        aiFeedback = evalRes.feedback;
      }
    }

    const baseExp = ans?.explanation ? String(ans.explanation) : undefined;
    const combinedExp =
      aiFeedback && baseExp ? `${aiFeedback} — ${baseExp}` : aiFeedback ?? baseExp;

    items.push({
      questionId: qId,
      text: String(q.text),
      chapterId,
      chapterName,
      answered,
      correct,
      partial,
      earned,
      marks,
      given,
      expected,
      explanation: combinedExp,
      aiFeedback,
      simulated: q.type === "short-answer",
    });
  }

  const earned = Math.round(items.reduce((sum, i) => sum + i.earned, 0) * 100) / 100;
  const total = items.reduce((sum, i) => sum + i.marks, 0);
  const percentage = total === 0 ? 0 : Math.round((earned / total) * 100);
  const correct = items.filter((i) => i.correct || (i.partial ?? false)).length;
  const incorrect = items.filter((i) => i.answered && !i.correct && !i.partial).length;
  const unanswered = items.filter((i) => !i.answered).length;

  const byChapter = new Map<string, TopicResult>();
  for (const item of items) {
    const chId = item.chapterId ?? "general";
    const row = byChapter.get(chId) ?? {
      chapterId: chId,
      name: item.chapterName ?? sampleChapterName(chId),
      earned: 0,
      total: 0,
      percentage: 0,
    };
    row.earned = Math.round((row.earned + item.earned) * 100) / 100;
    row.total += item.marks;
    byChapter.set(chId, row);
  }
  const topics = [...byChapter.values()].map((t) => ({
    ...t,
    percentage: t.total === 0 ? 0 : Math.round((t.earned / t.total) * 100),
  }));

  const submittedAt = new Date().toISOString();
  let attemptId = `a${Date.now()}`;
  const isUuidStudent =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      studentId
    );

  if (isUuidStudent) {
    const { data: attemptRow, error: insErr } = await db
      .from("test_attempts")
      .insert({
        student_id: studentId,
        test_id: testId,
        earned_marks: earned,
        total_marks: total,
        percentage,
        correct_count: correct,
        incorrect_count: incorrect,
        unanswered_count: unanswered,
        topic_breakdown: topics,
        submitted_at: submittedAt,
      })
      .select("id, submitted_at")
      .single();
    if (!insErr && attemptRow) {
      attemptId = String(attemptRow.id);
      if (items.length > 0) {
        await db.from("attempt_answers").insert(
          items.map((item) => ({
            attempt_id: attemptId,
            question_id: item.questionId,
            student_answer: item.given,
            is_correct: item.correct,
            earned_marks: item.earned,
          }))
        );
      }
      await db
        .from("test_progress")
        .delete()
        .eq("student_id", studentId)
        .eq("test_id", testId);
    }
  }
  serverCache.invalidateByTags("attempts", `attempts:${studentId}`, `progress:${studentId}`);

  return {
    id: attemptId,
    testId,
    testTitle: testRow?.title ? String(testRow.title) : undefined,
    classLevel: testRow?.class_level ? ((Number(testRow.class_level) === 12 ? 12 : 10) as 10 | 12) : undefined,
    answers,
    result: {
      earned,
      total,
      percentage,
      correct,
      incorrect,
      unanswered,
      items,
      topics,
    },
    submittedAt,
  };
}

// --- Auto-patched mock API exports ---
export const listMocks = listTests;

export const getMockById = getTestById;

export const submitMockAttempt = submitTestAttempt;

function mapAttemptRow(row: any, items: QuestionResult[] = [], answers: Record<string, string> = {}): Attempt {
  const testObj = row.test || {};
  const testId = String(row.test_id || testObj.id || "");
  const store = loadCustomStore();
  const localTest = store.tests.find((t) => t.id === testId) ?? sampleTests.find((t) => t.id === testId);
  const testTitle = testObj.title ? String(testObj.title) : localTest?.title;
  const rawClass = testObj.class_level ?? localTest?.classLevel;
  const classLevel: 10 | 12 | undefined =
    Number(rawClass) === 10 || Number(rawClass) === 12 ? (Number(rawClass) as 10 | 12) : undefined;
  const topics: TopicResult[] = Array.isArray(row.topic_breakdown) ? row.topic_breakdown : [];

  return {
    id: String(row.id),
    testId,
    testTitle,
    classLevel,
    answers,
    result: {
      earned: Number(row.earned_marks ?? 0),
      total: Number(row.total_marks ?? 0),
      percentage: Number(row.percentage ?? 0),
      correct: Number(row.correct_count ?? 0),
      incorrect: Number(row.incorrect_count ?? 0),
      unanswered: Number(row.unanswered_count ?? 0),
      items,
      topics,
    },
    submittedAt: String(row.submitted_at || new Date().toISOString()),
  };
}

export async function getAttemptById(
  userIdOrAttemptId: string,
  attemptIdOrIsAdmin?: string | boolean,
  isAdmin: boolean = false
): Promise<Attempt> {
  const key = `attempts:id:${userIdOrAttemptId}:${String(attemptIdOrIsAdmin ?? "")}:${isAdmin ? "1" : "0"}`;
  return serverCache.getOrFetch<Attempt>(
    key,
    async () => getAttemptByIdUncached(userIdOrAttemptId, attemptIdOrIsAdmin, isAdmin),
    { ttlMs: 300_000, staleWhileRevalidateMs: 600_000, tags: ["attempts"] }
  );
}

async function getAttemptByIdUncached(
  userIdOrAttemptId: string,
  attemptIdOrIsAdmin?: string | boolean,
  isAdmin: boolean = false
): Promise<Attempt> {
  if (!supabaseIsConfigured) {
    throw new HttpError(404, "Attempt not found");
  }
  const supabase = getSupabaseAdmin();
  let attemptId: string;
  let userId: string | undefined;
  let admin = false;

  if (typeof attemptIdOrIsAdmin === "string") {
    userId = userIdOrAttemptId;
    attemptId = attemptIdOrIsAdmin;
    admin = Boolean(isAdmin);
  } else {
    attemptId = userIdOrAttemptId;
    admin = Boolean(attemptIdOrIsAdmin);
  }

  let query = supabase.from("test_attempts").select("id, student_id, test_id, earned_marks, total_marks, percentage, correct_count, incorrect_count, unanswered_count, topic_breakdown, submitted_at, test:tests(id, title, class_level, subject_id, type, duration_minutes)").eq("id", attemptId);
  if (!admin) {
    // Always scope to the caller. The old code skipped the filter when userId was not a
    // UUID (demo/local ids), which let those callers read any attempt by guessing its id.
    if (!userId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
      throw new HttpError(403, "You can only view your own results.");
    }
    query = query.eq("student_id", userId);
  }
  const { data, error } = await query.maybeSingle();
  if (error || !data) throw new HttpError(404, "Attempt not found");

  const { data: ansRows } = await supabase
    .from("attempt_answers")
    .select("question_id, student_answer, is_correct, earned_marks")
    .eq("attempt_id", attemptId);

  const answers: Record<string, string> = {};
  const items: QuestionResult[] = [];
  const qIds = (ansRows ?? []).map((a: any) => String(a.question_id)).filter(Boolean);

  if (qIds.length > 0) {
    const [{ data: qRows }, { data: keyRows }] = await Promise.all([
      supabase.from("questions").select("id, chapter_id, type, text, marks, options").in("id", qIds),
      supabase.from("question_answers").select("question_id, correct_option_index, sample_answer, explanation").in("question_id", qIds),
    ]);
    const qMap = new Map((qRows ?? []).map((q: any) => [String(q.id), q]));
    const kMap = new Map((keyRows ?? []).map((k: any) => [String(k.question_id), k]));

    for (const ar of ansRows ?? []) {
      const qId = String(ar.question_id);
      const given = ar.student_answer ? String(ar.student_answer) : "";
      if (given) answers[qId] = given;
      const qRow = qMap.get(qId);
      const kRow = kMap.get(qId);
      const marks = Number(qRow?.marks ?? 1);
      const earned = Number(ar.earned_marks ?? 0);
      const options = Array.isArray(qRow?.options) ? qRow.options.map(String) : [];
      const expected =
        qRow?.type === "mcq"
          ? options[Number(kRow?.correct_option_index ?? -1)] ?? ""
          : String(kRow?.sample_answer ?? "");
      items.push({
        questionId: qId,
        text: qRow?.text ? String(qRow.text) : undefined,
        chapterId: qRow?.chapter_id ? String(qRow.chapter_id) : undefined,
        chapterName: qRow?.chapter_id ? sampleChapterName(String(qRow.chapter_id)) : undefined,
        answered: Boolean(given.trim()),
        correct: Boolean(ar.is_correct),
        partial: earned > 0 && earned < marks,
        earned,
        marks,
        given,
        expected,
        explanation: kRow?.explanation ? String(kRow.explanation) : undefined,
        simulated: qRow?.type === "short-answer",
      });
    }
  }

  return mapAttemptRow(data, items, answers);
}

export async function listAttempts(userId: string, testId?: string): Promise<Attempt[]> {
  if (!supabaseIsConfigured || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
    return [];
  }
  return serverCache.getOrFetch<Attempt[]>(
    `attempts:list:${userId}:${testId ?? "all"}`,
    async () => {
      const supabase = getSupabaseAdmin();
      let query = supabase
        .from("test_attempts")
        .select(
          "id, test_id, earned_marks, total_marks, percentage, correct_count, incorrect_count, unanswered_count, topic_breakdown, submitted_at, test:tests(id, title, class_level)"
        )
        .eq("student_id", userId)
        .order("submitted_at", { ascending: false });
      if (testId) query = query.eq("test_id", testId);
      const { data, error } = await query;
      if (error) throw new HttpError(500, error.message);
      return (data ?? []).map((r: any) => mapAttemptRow(r));
    },
    { ttlMs: 180_000, staleWhileRevalidateMs: 300_000, tags: ["attempts", `attempts:${userId}`] }
  );
}

export async function listSubjects() {
  if (!supabaseIsConfigured) {
    return sampleSubjects;
  }
  return serverCache.getOrFetch(
    "mocks:subjects",
    async () => {
      const supabase = getSupabaseAdmin();
      const { data, error } = await supabase.from("subjects").select("id, class_level, name, created_at").order("name", { ascending: true });
      if (error) throw new HttpError(500, error.message);
      return data && data.length > 0 ? data : sampleSubjects;
    },
    { ttlMs: 300_000, staleWhileRevalidateMs: 600_000, tags: ["mocks", "curriculum"] }
  );
}

export async function getTestProgress(userId: string, testId: string) {
  return serverCache.getOrFetch(
    `progress:${userId}:${testId}`,
    async () => {
      const supabase = getSupabaseAdmin();
      const { data } = await supabase
        .from("test_progress")
        .select("answers, current_question_index, updated_at")
        .eq("student_id", userId)
        .eq("test_id", testId)
        .maybeSingle();
      return data ?? null;
    },
    { ttlMs: 60_000, staleWhileRevalidateMs: 120_000, tags: [`progress:${userId}`] }
  );
}

export async function saveTestProgress(
  userId: string,
  testIdOrProgress: string | Record<string, any>,
  progressPayload?: any
) {
  const testId =
    typeof testIdOrProgress === "string"
      ? testIdOrProgress
      : String(testIdOrProgress?.testId ?? "");
  const progress = typeof testIdOrProgress === "string" ? progressPayload : testIdOrProgress;
  const nowIso = new Date().toISOString();
  const rowPayload = {
    student_id: userId,
    test_id: testId,
    answers: progress?.answers ?? {},
    current_question_index:
      progress?.currentQuestionIndex ?? progress?.current_question_index ?? progress?.index ?? 0,
    expires_at:
      progress?.expiresAt ??
      progress?.expires_at ??
      new Date(Date.now() + 60 * 60_000).toISOString(),
    updated_at: nowIso,
  };

  // Update server memory immediately so GET /api/mocks/progress is instant
  serverCache.set(
    `progress:${userId}:${testId}`,
    {
      answers: rowPayload.answers,
      current_question_index: rowPayload.current_question_index,
      updated_at: nowIso,
    },
    { ttlMs: 180_000, staleWhileRevalidateMs: 300_000, tags: [`progress:${userId}`] }
  );

  // Flush to Supabase in the background via the server's write-behind queue
  if (supabaseIsConfigured) {
    serverCache.enqueueWriteBehind(`progress:${userId}:${testId}`, async () => {
      const supabase = getSupabaseAdmin();
      await supabase.from("test_progress").upsert(rowPayload);
    });
  }
  return { success: true };
}

export async function clearTestProgress(userId: string, testId: string) {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from("test_progress")
    .delete()
    .eq("student_id", userId)
    .eq("test_id", testId);
  if (error) throw new HttpError(500, error.message);
  serverCache.invalidateByTags(`progress:${userId}`);
  return { success: true };
}

export function validateSubmissionInput(input: any):
  | { ok: true; testId: string; answers: Record<string, string> }
  | { ok: false; error: string } {
  if (!input || typeof input !== "object") {
    return { ok: false, error: "Invalid submission payload." };
  }
  const testId = typeof input.testId === "string" ? input.testId.trim() : "";
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (
    !uuidRegex.test(testId) &&
    !testId.startsWith("sample-") &&
    !testId.startsWith("test-") &&
    !testId.startsWith("mock-")
  ) {
    return { ok: false, error: "Valid testId is required." };
  }
  if (!input.answers || typeof input.answers !== "object" || Array.isArray(input.answers)) {
    return { ok: false, error: "Answers map is required." };
  }
  const answers: Record<string, string> = {};
  for (const [k, v] of Object.entries(input.answers)) {
    if (typeof v === "string") answers[k] = v;
    else if (typeof v === "number" || typeof v === "boolean") answers[k] = String(v);
  }
  return { ok: true, testId, answers };
}

export type AnswerKeyRecord = {
  questionId: string;
  correctOptionIndex: number | null;
  keywords: string[];
  sampleAnswer: string | null;
  explanation: string | null;
};

export function scoreQuestionPure(
  q: Question,
  ans: AnswerKeyRecord | undefined,
  rawGiven: string | undefined
): QuestionResult {
  const options = q.options ?? [];
  const marks = q.marks ?? 1;
  const chapterId = q.chapterId;
  const chapterName = q.chapterName ?? sampleChapterName(chapterId);
  const answered = rawGiven !== undefined && String(rawGiven).trim() !== "";

  let correct = false;
  let partial = false;
  let earned = 0;
  let expected = "";
  let given = "";
  let aiFeedback: string | undefined;

  if (q.type === "mcq") {
    const correctIdx =
      typeof ans?.correctOptionIndex === "number"
        ? ans.correctOptionIndex
        : q.correctOptionIndex ?? -1;
    expected = options[correctIdx] ?? "";
    if (answered) {
      const asIdx = Number(rawGiven);
      if (!Number.isNaN(asIdx) && options[asIdx] !== undefined) {
        given = options[asIdx];
        correct = asIdx === correctIdx;
      } else {
        given = String(rawGiven).trim();
        correct = given === expected;
      }
      earned = correct ? marks : 0;
    }
  } else {
    expected = ans?.sampleAnswer ?? q.sampleAnswer ?? "";
    const kw = ans?.keywords ?? q.keywords ?? extractKeywordsFromAnswer(expected);
    if (answered) {
      given = String(rawGiven).trim();
      const evalRes = evaluateSubjectiveHeuristic(given, expected, kw, marks);
      earned = evalRes.earnedMarks;
      correct = evalRes.correct;
      partial = evalRes.partial;
      aiFeedback = evalRes.feedback;
    }
  }

  return {
    questionId: q.id,
    text: q.text,
    chapterId,
    chapterName,
    answered,
    correct,
    partial,
    earned,
    marks,
    given,
    expected,
    explanation: ans?.explanation ?? q.explanation,
    aiFeedback,
    simulated: q.type === "short-answer",
  };
}

export function scoreAttemptPure(
  questions: Question[],
  answerKeys: Map<string, AnswerKeyRecord>,
  answers: Record<string, string>,
  chapterNames?: Map<string, string>
): ScoreResult {
  const items: QuestionResult[] = questions.map((q) => {
    const item = scoreQuestionPure(q, answerKeys.get(q.id), answers[q.id]);
    if (chapterNames && q.chapterId && chapterNames.has(q.chapterId)) {
      item.chapterName = chapterNames.get(q.chapterId);
    }
    return item;
  });

  const earned = Math.round(items.reduce((sum, i) => sum + i.earned, 0) * 100) / 100;
  const total = items.reduce((sum, i) => sum + i.marks, 0);
  const percentage = total === 0 ? 0 : Math.round((earned / total) * 100);
  const correct = items.filter((i) => i.correct || (i.partial ?? false)).length;
  const incorrect = items.filter((i) => i.answered && !i.correct && !i.partial).length;
  const unanswered = items.filter((i) => !i.answered).length;

  const byChapter = new Map<string, TopicResult>();
  for (const item of items) {
    const chId = item.chapterId ?? "general";
    const row = byChapter.get(chId) ?? {
      chapterId: chId,
      name: item.chapterName ?? sampleChapterName(chId),
      earned: 0,
      total: 0,
      percentage: 0,
    };
    row.earned = Math.round((row.earned + item.earned) * 100) / 100;
    row.total += item.marks;
    byChapter.set(chId, row);
  }
  const topics = [...byChapter.values()].map((t) => ({
    ...t,
    percentage: t.total === 0 ? 0 : Math.round((t.earned / t.total) * 100),
  }));

  return {
    earned,
    total,
    percentage,
    correct,
    incorrect,
    unanswered,
    items,
    topics,
  };
}
