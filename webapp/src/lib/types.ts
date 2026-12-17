export type AppRole = "student" | "teacher" | "admin";

export type AppSession = {
  userId: string;
  role: AppRole;
  displayName: string;
  email: string;
  /** School registration number typed at sign-in. */
  regNo?: string;
  /** Student section (e.g. "A", "B"); only used for students, ignored for teachers. */
  section?: string;
  /** Teacher subject (e.g. "Mathematics"); only used for teachers, ignored for students. */
  subject?: string;
  /** The admin profile opened by the local shortcut. */
  admin?: boolean;
};

export type QuestionType = "mcq" | "short-answer";

export type Question = {
  id: string;
  classLevel: 10 | 12;
  subjectId: string;
  chapterId: string;
  chapterName?: string;
  type: QuestionType;
  text: string;
  marks: number;
  options?: string[];
  correctOptionIndex?: number;
  /** Short answers: key words or phrases extracted from the reference answer. */
  keywords?: string[];
  sampleAnswer?: string;
  explanation?: string;
  sourceYear?: number;
  sourceLabel: "verified-pyq" | "sample";
};

export type Chapter = { id: string; name: string };

export type Subject = {
  id: string;
  classLevel: 10 | 12;
  name: string;
  chapters: Chapter[];
};

export type Test = {
  id: string;
  title: string;
  classLevel: 10 | 12;
  subjectId: string;
  subjectName?: string;
  type: "mock" | "revision";
  durationMinutes: number;
  questionIds: string[];
  totalMarks?: number;
  questions?: Question[];
  isCustom?: boolean;
  createdAt?: string;
};

export type QuestionResult = {
  questionId: string;
  text?: string;
  chapterId?: string;
  chapterName?: string;
  answered: boolean;
  correct: boolean;
  partial?: boolean;
  earned: number;
  marks: number;
  given: string;
  expected: string;
  explanation?: string;
  aiFeedback?: string;
  simulated: boolean;
};

export type TopicResult = {
  chapterId: string;
  name: string;
  earned: number;
  total: number;
  percentage: number;
};

export type ScoreResult = {
  earned: number;
  total: number;
  percentage: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  items: QuestionResult[];
  topics: TopicResult[];
};

export type Attempt = {
  id: string;
  testId: string;
  testTitle?: string;
  classLevel?: 10 | 12;
  answers: Record<string, string>;
  result: ScoreResult;
  submittedAt: string;
};
