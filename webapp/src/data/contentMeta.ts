import type { Subject, Test } from "@/lib/types";

/*
 * Lightweight curriculum & mock test metadata for client-side navigation, shelves, and dashboards.
 * Separated from raw question payloads so `"use client"` components never bundle full question banks.
 */

export const subjects: Subject[] = [
  {
    id: "maths-10",
    classLevel: 10,
    name: "Maths",
    chapters: [
      { id: "linear-equations", name: "Linear equations" },
      { id: "arithmetic-progressions", name: "Arithmetic progressions" },
      { id: "quadratic-equations", name: "Quadratic equations" },
      { id: "triangles", name: "Triangles" },
      { id: "trigonometry", name: "Introduction to trigonometry" },
      { id: "statistics-10", name: "Statistics and probability" },
    ],
  },
  {
    id: "science-10",
    classLevel: 10,
    name: "Science",
    chapters: [
      { id: "chemical-reactions", name: "Chemical reactions and equations" },
      { id: "acids-bases-salts", name: "Acids, bases and salts" },
      { id: "life-processes", name: "Life processes" },
      { id: "light", name: "Light, reflection and refraction" },
      { id: "electricity", name: "Electricity" },
    ],
  },
  {
    id: "social-science-10",
    classLevel: 10,
    name: "Social Science",
    chapters: [
      { id: "nationalism-india", name: "Nationalism in India" },
      { id: "resources-development", name: "Resources and development" },
      { id: "power-sharing", name: "Power sharing" },
      { id: "development-economics", name: "Development" },
    ],
  },
  {
    id: "english-10",
    classLevel: 10,
    name: "English",
    chapters: [
      { id: "reading-grammar-10", name: "Reading and grammar" },
      { id: "first-flight-10", name: "First Flight prose and poetry" },
    ],
  },
  {
    id: "maths-12",
    classLevel: 12,
    name: "Mathematics",
    chapters: [
      { id: "relations-functions", name: "Relations and functions" },
      { id: "matrices-determinants", name: "Matrices and determinants" },
      { id: "calculus-continuity", name: "Continuity and differentiability" },
      { id: "integrals", name: "Integrals" },
    ],
  },
  {
    id: "physics-12",
    classLevel: 12,
    name: "Physics",
    chapters: [
      { id: "electrostatics", name: "Electric charges and fields" },
      { id: "current-electricity", name: "Current electricity" },
      { id: "ray-optics", name: "Ray optics and optical instruments" },
    ],
  },
  {
    id: "chemistry-12",
    classLevel: 12,
    name: "Chemistry",
    chapters: [
      { id: "solutions-12", name: "Solutions" },
      { id: "electrochemistry", name: "Electrochemistry" },
      { id: "chemical-kinetics", name: "Chemical kinetics" },
    ],
  },
];

const QUESTION_MARKS_BY_ID: Record<string, number> = {
  m1: 1,
  m2: 1,
  m3: 2,
  m4: 1,
  m5: 2,
  m6: 1,
  s1: 1,
  s2: 1,
  s3: 2,
  s4: 1,
  s5: 1,
  s6: 2,
  m12_1: 1,
  m12_2: 2,
  m12_3: 1,
  m12_4: 2,
  p12_1: 1,
  p12_2: 2,
  c12_1: 1,
  c12_2: 2,
};

export const tests: Test[] = [
  {
    id: "mock-maths-1",
    title: "Maths mock test 1",
    classLevel: 10,
    subjectId: "maths-10",
    subjectName: "Maths",
    type: "mock",
    durationMinutes: 15,
    questionIds: ["m1", "m2", "m3", "m4", "m5", "m6"],
    totalMarks: 8,
  },
  {
    id: "mock-science-1",
    title: "Science mock test 1",
    classLevel: 10,
    subjectId: "science-10",
    subjectName: "Science",
    type: "mock",
    durationMinutes: 15,
    questionIds: ["s1", "s2", "s3", "s4", "s5", "s6"],
    totalMarks: 8,
  },
  {
    id: "mock-maths-12-1",
    title: "Mathematics mock test 1",
    classLevel: 12,
    subjectId: "maths-12",
    subjectName: "Mathematics",
    type: "mock",
    durationMinutes: 15,
    questionIds: ["m12_1", "m12_2", "m12_3", "m12_4"],
    totalMarks: 6,
  },
  {
    id: "mock-physics-12-1",
    title: "Physics mock test 1",
    classLevel: 12,
    subjectId: "physics-12",
    subjectName: "Physics",
    type: "mock",
    durationMinutes: 15,
    questionIds: ["p12_1", "p12_2"],
    totalMarks: 3,
  },
  {
    id: "mock-chemistry-12-1",
    title: "Chemistry mock test 1",
    classLevel: 12,
    subjectId: "chemistry-12",
    subjectName: "Chemistry",
    type: "mock",
    durationMinutes: 15,
    questionIds: ["c12_1", "c12_2"],
    totalMarks: 3,
  },
];

export const testById = (id: string) => tests.find((t) => t.id === id);
export const subjectById = (id: string) => subjects.find((s) => s.id === id);
export const chapterName = (chapterId: string) =>
  subjects.flatMap((s) => s.chapters).find((c) => c.id === chapterId)?.name ?? chapterId;

export const testMarks = (test: Test) => {
  if (typeof test.totalMarks === "number" && test.totalMarks > 0) return test.totalMarks;
  if (test.questions && test.questions.length > 0) {
    return test.questions.reduce((sum, q) => sum + (q.marks ?? 0), 0);
  }
  return test.questionIds.reduce((sum, id) => sum + (QUESTION_MARKS_BY_ID[id] ?? 0), 0);
};
