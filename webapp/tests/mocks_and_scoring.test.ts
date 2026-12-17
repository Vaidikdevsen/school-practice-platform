import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateSubjectiveHeuristic,
  matchesKeywords,
  scoreAttemptPure,
  scoreQuestionPure,
  submitTestAttempt,
  validateCreateMockInput,
  validateSubmissionInput,
  type AnswerKeyRecord,
} from "../src/services/mockService";
import {
  safeSlug,
  signStreamQuery,
  verifyStreamQuery,
} from "../src/services/revisionService";
import type { Question } from "../src/lib/types";

const sampleQuestions: Question[] = [
  {
    id: "10000000-0000-4000-8000-000000000101",
    classLevel: 10,
    subjectId: "maths-10",
    chapterId: "linear-equations",
    chapterName: "Linear equations",
    type: "mcq",
    text: "If 2x + 6 = 14, what is x?",
    marks: 1,
    options: ["3", "4", "5", "8"],
    sourceLabel: "verified-pyq",
  },
  {
    id: "10000000-0000-4000-8000-000000000206",
    classLevel: 10,
    subjectId: "science-10",
    chapterId: "light",
    chapterName: "Light, reflection and refraction",
    type: "short-answer",
    text: "State the law of reflection in one line.",
    marks: 2,
    options: [],
    sourceLabel: "verified-pyq",
  },
];

const answerKeys = new Map<string, AnswerKeyRecord>([
  [
    "10000000-0000-4000-8000-000000000101",
    {
      questionId: "10000000-0000-4000-8000-000000000101",
      correctOptionIndex: 1,
      keywords: [],
      sampleAnswer: null,
      explanation: "Subtract 6 from both sides to get 2x = 8, so x = 4.",
    },
  ],
  [
    "10000000-0000-4000-8000-000000000206",
    {
      questionId: "10000000-0000-4000-8000-000000000206",
      correctOptionIndex: null,
      keywords: ["angle of incidence", "angle of reflection"],
      sampleAnswer: "The angle of incidence is equal to the angle of reflection.",
      explanation: "Also, the incident ray, reflected ray and normal lie in the same plane.",
    },
  ],
]);

test("MCQ scoring accepts both option index and option text", () => {
  const q = sampleQuestions[0];
  const key = answerKeys.get(q.id);

  const byIndex = scoreQuestionPure(q, key, "1");
  assert.equal(byIndex.correct, true);
  assert.equal(byIndex.earned, 1);
  assert.equal(byIndex.given, "4");
  assert.equal(byIndex.expected, "4");

  const byText = scoreQuestionPure(q, key, "4");
  assert.equal(byText.correct, true);
  assert.equal(byText.earned, 1);

  const wrong = scoreQuestionPure(q, key, "0");
  assert.equal(wrong.correct, false);
  assert.equal(wrong.earned, 0);
  assert.equal(wrong.given, "3");
});

test("Short-answer keyword matching and full attempt topic breakdown", () => {
  assert.equal(
    matchesKeywords("The angle of incidence equals the angle of reflection.", [
      "angle of incidence",
      "angle of reflection",
    ]),
    true
  );
  assert.equal(matchesKeywords("Light bounces off mirrors", ["angle of incidence"]), false);

  const result = scoreAttemptPure(
    sampleQuestions,
    answerKeys,
    {
      "10000000-0000-4000-8000-000000000101": "1",
      "10000000-0000-4000-8000-000000000206": "Angle of incidence is equal to angle of reflection",
    },
    new Map([
      ["linear-equations", "Linear equations"],
      ["light", "Light, reflection and refraction"],
    ])
  );

  assert.equal(result.earned, 3);
  assert.equal(result.total, 3);
  assert.equal(result.percentage, 100);
  assert.equal(result.correct, 2);
  assert.equal(result.incorrect, 0);
  assert.equal(result.unanswered, 0);
  assert.equal(result.topics.length, 2);
});

test("Subjective evaluation awards partial marks for partially correct answers", () => {
  const reference =
    "Light must travel from a denser medium to a rarer medium and the angle of incidence must be greater than the critical angle.";
  const keywords = ["denser medium", "rarer medium", "critical angle"];

  const full = evaluateSubjectiveHeuristic(
    "Light travels from a denser medium to a rarer medium with angle of incidence greater than the critical angle.",
    reference,
    keywords,
    2
  );
  assert.equal(full.earnedMarks, 2);
  assert.equal(full.correct, true);

  const partial = evaluateSubjectiveHeuristic(
    "Light travels from a denser medium to a rarer medium.",
    reference,
    keywords,
    2
  );
  assert.equal(partial.earnedMarks > 0 && partial.earnedMarks < 2, true);
  assert.equal(partial.partial, true);

  const wrong = evaluateSubjectiveHeuristic(
    "Sound waves require a medium to travel.",
    reference,
    keywords,
    2
  );
  assert.equal(wrong.earnedMarks, 0);
});

test("validateCreateMockInput enforces class without section, 1-30 mins, 1-15 questions, and 2-4 MCQ options", () => {
  // Reject section option
  assert.equal(
    validateCreateMockInput({
      title: "Test 1",
      classLevel: 10,
      section: "A",
      durationMinutes: 15,
      questions: [{ type: "mcq", text: "Q1?", options: ["A", "B"], correctOptionIndex: 0 }],
    }).ok,
    false
  );

  // Reject duration > 30 mins
  assert.equal(
    validateCreateMockInput({
      title: "Test 1",
      classLevel: 10,
      durationMinutes: 35,
      questions: [{ type: "mcq", text: "Q1?", options: ["A", "B"], correctOptionIndex: 0 }],
    }).ok,
    false
  );

  // Reject MCQ with < 2 or > 4 options
  assert.equal(
    validateCreateMockInput({
      title: "Test 1",
      classLevel: 10,
      durationMinutes: 20,
      questions: [{ type: "mcq", text: "Q1?", options: ["Only 1"], correctOptionIndex: 0 }],
    }).ok,
    false
  );
  assert.equal(
    validateCreateMockInput({
      title: "Test 1",
      classLevel: 10,
      durationMinutes: 20,
      questions: [
        { type: "mcq", text: "Q1?", options: ["1", "2", "3", "4", "5"], correctOptionIndex: 0 },
      ],
    }).ok,
    false
  );

  // Reject > 15 questions
  const sixteenQuestions = Array.from({ length: 16 }, (_, i) => ({
    type: "mcq",
    text: `Question ${i + 1}?`,
    options: ["Yes", "No"],
    correctOptionIndex: 0,
  }));
  assert.equal(
    validateCreateMockInput({
      title: "Too many questions",
      classLevel: 12,
      durationMinutes: 30,
      questions: sixteenQuestions,
    }).ok,
    false
  );

  // Accept valid mixed MCQ (2-4 options) and Subjective mock test
  const valid = validateCreateMockInput({
    title: "Class 10 Mixed Mock",
    classLevel: 10,
    durationMinutes: 30,
    questions: [
      {
        type: "mcq",
        text: "Is 2 prime?",
        marks: 1,
        options: ["Yes", "No"],
        correctOptionIndex: 0,
      },
      {
        type: "subjective",
        text: "Define Ohm's law.",
        marks: 2,
        sampleAnswer: "Potential difference is directly proportional to current at constant temperature.",
      },
    ],
  });
  assert.equal(valid.ok, true);
});

test("validateSubmissionInput validates test UUID and answers map", () => {
  assert.equal(validateSubmissionInput({ testId: "not-a-uuid", answers: {} }).ok, false);
  assert.equal(
    validateSubmissionInput({
      testId: "11111111-1111-4111-8111-111111111101",
      answers: null,
    }).ok,
    false
  );
  const valid = validateSubmissionInput({
    testId: "11111111-1111-4111-8111-111111111101",
    answers: { q1: "1", q2: "Chlorophyll" },
  });
  assert.equal(valid.ok, true);
});

test("submitTestAttempt rejects empty answers map to prevent answer key dumping", async () => {
  await assert.rejects(
    () => submitTestAttempt("local-student", "11111111-1111-4111-8111-111111111101", {}),
    /answer at least one question/i
  );
});

test("safeSlug and signed stream query protect revision PDF paths and iframe streaming", () => {
  assert.equal(safeSlug("quadratic-equations"), "quadratic-equations");
  assert.equal(safeSlug("../10/maths/secret"), "");
  assert.equal(safeSlug("10/maths/2024"), "");

  const now = 1_700_000_000_000;
  const signed = signStreamQuery(
    {
      id: "rev-1",
      chapter: "quadratic-equations",
      class: 10,
      subject: "maths",
      path: "10/maths/quadratic-equations.pdf",
    },
    now
  );
  const params = new URLSearchParams(signed.queryString);
  assert.equal(verifyStreamQuery(params, now + 1000), true);
  // Tampered path or expired token must fail verification
  params.set("path", "10/maths/other.pdf");
  assert.equal(verifyStreamQuery(params, now + 1000), false);
});
