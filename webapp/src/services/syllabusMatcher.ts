import { questions, subjects } from "@/data/content";
import { dailyQuestions } from "@/data/daily";
import {
  getCustomChapterKeywordsMap,
  getCustomChaptersList,
} from "@/functions/adminCurriculum";
import {
  STUDENT_STUDY_ONLY_REPLY,
  answerAdminWebsiteHelp,
  adminStarterQuestions,
  isWebsiteHelpQuestion,
  answerWebsiteHelp,
  isClearlyOffTopicForStudent,
  isStudyRelatedQuestion as baseIsStudyRelatedQuestion,
  answerBuiltInStudyQuestion as baseAnswerBuiltInStudyQuestion,
  teacherStarterQuestions,
  type TutorUserRole,
} from "@/lib/syllabusMatcher";

/*
 * Syllabus keyword matcher. It looks for the sample question or admin-configured chapter
 * that shares the most words/keywords with what the student typed and returns that
 * question's own explanation or chapter study summary.
 */
export type TutorCommand = "steps" | "explain" | null;
export type SyllabusEntry = {
  text: string;
  answer: string;
  classLevel: 10 | 12;
  chapterId?: string;
  keywords?: string[];
};
export type SyllabusMatch = { entry: SyllabusEntry; score: number };

export {
  STUDENT_STUDY_ONLY_REPLY,
  answerAdminWebsiteHelp,
  adminStarterQuestions,
  isWebsiteHelpQuestion,
  answerWebsiteHelp,
  isClearlyOffTopicForStudent,
  teacherStarterQuestions,
  type TutorUserRole,
};

const basePool: SyllabusEntry[] = [
  ...questions.flatMap((q) => {
    const answer = q.explanation ?? q.sampleAnswer;
    return answer
      ? [
          {
            text: q.text,
            answer,
            classLevel: q.classLevel,
            chapterId: q.chapterId,
            keywords: q.keywords,
          },
        ]
      : [];
  }),
  ...dailyQuestions.map((q) => ({
    text: q.text,
    answer: q.sampleAnswer,
    classLevel: q.classLevel,
    chapterId: q.chapterId,
  })),
];

const SKIP = new Set([
  "the", "and", "for", "are", "was", "what", "why", "how", "does", "did",
  "with", "that", "this", "from", "into", "when", "which", "explain", "give",
  "tell", "about", "can", "you", "your", "its", "has", "have", "who", "not", "steps",
]);

export const wordsOf = (s: string) =>
  (s.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(
    (w) => (w.length >= 3 || /\d/.test(w)) && !SKIP.has(w)
  );

/** Splits a leading `/steps` or `/explain` off the question. */
export function parseCommand(raw: string): {
  command: TutorCommand;
  question: string;
} {
  const m = /^\s*\/(steps|explain)\b\s*/i.exec(raw);
  if (!m) return { command: null, question: raw.trim() };
  return {
    command: m[1].toLowerCase() as "steps" | "explain",
    question: raw.slice(m[0].length).trim(),
  };
}

function getDynamicPool(): SyllabusEntry[] {
  const kwMap = getCustomChapterKeywordsMap();
  const customChaps = getCustomChaptersList();

  const enrichedBase = basePool.map((entry) => {
    const chKeywords = entry.chapterId ? kwMap[entry.chapterId] ?? [] : [];
    return {
      ...entry,
      keywords: [...(entry.keywords ?? []), ...chKeywords],
    };
  });

  const chapterEntries: SyllabusEntry[] = [];
  for (const s of subjects) {
    for (const c of s.chapters) {
      const kws = kwMap[c.id] ?? [];
      if (kws.length > 0) {
        chapterEntries.push({
          text: `${c.name} (${s.name}): ${kws.join(" ")}`,
          answer: `This topic belongs to CBSE Class ${s.classLevel} ${s.name} — Chapter "${c.name}". Key syllabus concepts include: ${kws.join(", ")}.`,
          classLevel: s.classLevel,
          chapterId: c.id,
          keywords: kws,
        });
      }
    }
  }

  for (const cc of customChaps) {
    const cls: 10 | 12 = cc.subject_id.endsWith("-12") ? 12 : 10;
    const kws = kwMap[cc.id] ?? cc.keywords ?? [];
    if (kws.length > 0) {
      chapterEntries.push({
        text: `${cc.name}: ${kws.join(" ")}`,
        answer: `This topic is covered in CBSE Class ${cls} Chapter "${cc.name}". Key concepts: ${kws.join(", ")}.`,
        classLevel: cls,
        chapterId: cc.id,
        keywords: kws,
      });
    }
  }

  return [...enrichedBase, ...chapterEntries];
}

/** Best-matching entries (score of 2 or more shared words) for the class, best first. */
export function findMatches(
  question: string,
  classLevel: 10 | 12,
  limit = 3
): SyllabusMatch[] {
  const asked = new Set(wordsOf(question));
  const qLower = question.toLowerCase();
  const found: SyllabusMatch[] = [];
  const activePool = getDynamicPool();

  for (const entry of activePool) {
    if (entry.classLevel !== classLevel) continue;
    const have = new Set(wordsOf(entry.text));
    let score = 0;
    asked.forEach((w) => {
      if (have.has(w)) score += 1;
    });
    if (entry.keywords) {
      for (const kw of entry.keywords) {
        const kwLower = kw.toLowerCase().trim();
        if (kwLower && qLower.includes(kwLower)) {
          score += 1;
        }
      }
    }
    if (score >= 2) found.push({ entry, score });
  }
  return found.sort((a, b) => b.score - a.score).slice(0, limit);
}

/** Numbered steps: one per sentence of the explanation. */
export function formatSteps(answer: string): string {
  const parts = answer
    .split(/(?<=[.!?])\s+|\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return answer;
  return parts.map((p, i) => `Step ${i + 1}: ${p}`).join("\n");
}

export type SyllabusReply = { text: string; matched: boolean };

export function answerFromSyllabus(
  question: string,
  classLevel: 10 | 12,
  command: TutorCommand = null
): SyllabusReply {
  const best = findMatches(question, classLevel, 1)[0];
  if (!best) {
    return {
      matched: false,
      text: "I do not have a sample answer for that yet, so I will not guess. You can save it as a doubt for a teacher.",
    };
  }
  let body = best.entry.answer;
  if (command === "steps") body = formatSteps(body);
  else if (command === "explain") body = `In simple words: ${body}`;
  return {
    matched: true,
    text: `${body}\n\nThis comes from the sample question: "${best.entry.text}"`,
  };
}

/** Checks whether a question is study-related, including custom admin-configured chapter keywords. */
export function isStudyRelatedQuestion(rawQuestion: string): boolean {
  const q = rawQuestion.trim();
  if (!q) return false;
  if (isClearlyOffTopicForStudent(q)) return false;
  if (baseIsStudyRelatedQuestion(q)) return true;
  if (findMatches(q, 10, 1).length > 0 || findMatches(q, 12, 1).length > 0) {
    return true;
  }
  return false;
}

export function answerBuiltInStudyQuestion(
  question: string,
  classLevel: 10 | 12,
  command: TutorCommand = null
): SyllabusReply | null {
  const primary = findMatches(question, classLevel, 1)[0];
  const secondary = primary ?? findMatches(question, classLevel === 10 ? 12 : 10, 1)[0];
  if (secondary) {
    let body = secondary.entry.answer;
    if (command === "steps") body = formatSteps(body);
    else if (command === "explain") body = `In simple words: ${body}`;
    return {
      matched: true,
      text: `${body}\n\nThis comes from the sample question: "${secondary.entry.text}"`,
    };
  }
  return baseAnswerBuiltInStudyQuestion(question, classLevel, command);
}

/** A few starter questions for the chosen class. */
export function starterQuestions(classLevel: 10 | 12, count = 3): string[] {
  return basePool
    .filter((e) => e.classLevel === classLevel)
    .slice(0, count)
    .map((e) => e.text);
}
