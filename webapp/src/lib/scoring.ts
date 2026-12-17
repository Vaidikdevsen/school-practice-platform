import type { Question, QuestionResult, ScoreResult, TopicResult } from "./types";
import { chapterName } from "@/data/contentMeta";
import { supabase } from "./supabase";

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
  text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();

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

export function evaluateSubjectiveAnswer(
  studentAnswer: string,
  expectedAnswer: string,
  keywords: string[] = [],
  maxMarks: number = 2
): {
  earnedMarks: number;
  accuracyPercent: number;
  correct: boolean;
  partial: boolean;
  feedback: string;
} {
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

  if (!negationMismatch && keywords.length > 0 && matchesKeywords(studentAnswer, keywords)) {
    return {
      earnedMarks: maxMarks,
      accuracyPercent: 100,
      correct: true,
      partial: false,
      feedback: `AI Evaluation (100% accuracy): Full marks (${maxMarks}/${maxMarks}) awarded for covering all required key concepts.`,
    };
  }

  const studentWords = studentNorm.split(" ").filter(Boolean);
  const studentStems = new Set(studentWords.map(stemWord));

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

  let combinedRatio = 0;
  if (uniqueExpectedStems.length > 0 && keywords.length > 0) {
    combinedRatio = keywordRatio > 0 ? Math.max(tokenRatio, keywordRatio * 0.65 + tokenRatio * 0.35) : tokenRatio * 0.5;
  } else if (uniqueExpectedStems.length > 0) {
    combinedRatio = tokenRatio;
  } else if (keywords.length > 0) {
    combinedRatio = keywordRatio;
  }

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

function scoreQuestion(question: Question, given: string | undefined): QuestionResult {
  const answered = given !== undefined && given.trim() !== "";
  let correct = false;
  let partial = false;
  let earned = 0;
  let expected = "";
  let shown = "";
  let aiFeedback: string | undefined;

  if (question.type === "mcq") {
    const options = question.options ?? [];
    expected = options[question.correctOptionIndex ?? -1] ?? "";
    if (answered) {
      const asIdx = Number(given);
      if (!Number.isNaN(asIdx) && options[asIdx] !== undefined) {
        shown = options[asIdx];
        correct = asIdx === question.correctOptionIndex;
      } else {
        shown = (given ?? "").trim();
        correct = shown === expected;
      }
      earned = correct ? question.marks : 0;
    }
  } else {
    expected = question.sampleAnswer ?? "";
    const kw = question.keywords ?? extractKeywordsFromAnswer(expected);
    if (answered) {
      shown = (given as string).trim();
      const evalRes = evaluateSubjectiveAnswer(shown, expected, kw, question.marks);
      earned = evalRes.earnedMarks;
      correct = evalRes.correct;
      partial = evalRes.partial;
      aiFeedback = evalRes.feedback;
    }
  }

  const baseExp = question.explanation;
  const combinedExp = aiFeedback && baseExp ? `${aiFeedback} — ${baseExp}` : aiFeedback ?? baseExp;

  return {
    questionId: question.id,
    text: question.text,
    chapterId: question.chapterId,
    chapterName: question.chapterName ?? chapterName(question.chapterId),
    answered,
    correct,
    partial,
    earned,
    marks: question.marks,
    given: shown,
    expected,
    explanation: combinedExp,
    aiFeedback,
    simulated: question.type === "short-answer",
  };
}

export function scoreAttempt(
  testQuestions: Question[],
  answers: Record<string, string>,
): ScoreResult {
  const items = testQuestions.map((q) => scoreQuestion(q, answers[q.id]));
  const earned = Math.round(items.reduce((sum, i) => sum + i.earned, 0) * 100) / 100;
  const total = items.reduce((sum, i) => sum + i.marks, 0);

  const byChapter = new Map<string, TopicResult>();
  testQuestions.forEach((q, index) => {
    const item = items[index];
    const row = byChapter.get(q.chapterId) ?? {
      chapterId: q.chapterId,
      name: q.chapterName ?? chapterName(q.chapterId),
      earned: 0,
      total: 0,
      percentage: 0,
    };
    row.earned = Math.round((row.earned + item.earned) * 100) / 100;
    row.total += item.marks;
    byChapter.set(q.chapterId, row);
  });
  const topics = [...byChapter.values()].map((t) => ({
    ...t,
    percentage: t.total === 0 ? 0 : Math.round((t.earned / t.total) * 100),
  }));

  return {
    earned,
    total,
    percentage: total === 0 ? 0 : Math.round((earned / total) * 100),
    correct: items.filter((i) => i.correct || (i.partial ?? false)).length,
    incorrect: items.filter((i) => i.answered && !i.correct && !i.partial).length,
    unanswered: items.filter((i) => !i.answered).length,
    items,
    topics,
  };
}

/** Topics below this percentage are suggested for revision. */
export const REVISION_THRESHOLD = 60;

export async function submitTestAttempt(testId: string, answers: Record<string, string>) {
  const res = await fetch(`/api/mocks/${encodeURIComponent(testId)}/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answers }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Submission failed");
  }
  return data.attempt ?? data;
}