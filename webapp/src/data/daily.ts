/*
 * Question of the day pool. These test understanding, not recall, and have no options.
 * The student types an answer. A simulated check looks for key ideas (see lib/qotd.ts).
 * Replaced by database content later.
 */
export type DailyQuestion = {
  id: string;
  classLevel: 10 | 12;
  subjectId: string;
  chapterId: string;
  text: string;
  /** Each inner list is one key idea. Any word in the list counts as covering that idea. */
  concepts: string[][];
  /** How many key ideas an answer needs to cover. */
  need: number;
  sampleAnswer: string;
};

export const dailyQuestions: DailyQuestion[] = [
  {
    id: "d1",
    classLevel: 10,
    subjectId: "science-10",
    chapterId: "life-processes",
    text: "A healthy plant is kept in a dark room for several days and watered every day, but it slowly weakens and wilts. Explain why this happens.",
    concepts: [
      ["photosynthesis", "make food", "makes food", "food", "glucose", "starch"],
      ["light", "sunlight", "dark"],
      ["energy", "stored", "starve", "use up", "used up"],
    ],
    need: 2,
    sampleAnswer:
      "Without light the plant cannot carry out photosynthesis, so it cannot make food. It slowly uses up its stored food and runs out of energy, so it weakens and wilts even though it has water.",
  },
  {
    id: "d2",
    classLevel: 10,
    subjectId: "maths-10",
    chapterId: "quadratic-equations",
    text: "A quadratic equation has a discriminant equal to zero. What does this tell you about its roots, and how does its graph meet the x-axis?",
    concepts: [
      ["equal", "same", "repeated", "one root", "single", "twice"],
      ["touch", "touches", "tangent", "just touches", "one point", "single point"],
      ["real"],
    ],
    need: 2,
    sampleAnswer:
      "The roots are real and equal, so there is only one solution. The graph touches the x-axis at exactly one point without crossing it.",
  },
  {
    id: "d3",
    classLevel: 10,
    subjectId: "science-10",
    chapterId: "light",
    text: "A spoon in a glass of water looks bent at the water surface. Explain why, in your own words.",
    concepts: [
      ["refraction", "refract", "bends", "bending", "changes direction", "change direction"],
      ["light"],
      ["speed", "denser", "medium", "air and water", "water and air"],
    ],
    need: 2,
    sampleAnswer:
      "Light changes speed when it moves from water into air, so it bends. This is refraction. Our eyes trace the bent rays back in a straight line, so the spoon seems to be in a different place and looks bent.",
  },
  {
    id: "d4",
    classLevel: 10,
    subjectId: "maths-10",
    chapterId: "arithmetic-progressions",
    text: "If you add the same number to every term of an arithmetic progression, why does the common difference stay the same?",
    concepts: [
      ["difference", "subtract", "subtraction", "gap"],
      ["same", "cancel", "cancels", "constant", "unchanged", "equal"],
      ["every term", "each term", "all terms", "both terms"],
    ],
    need: 2,
    sampleAnswer:
      "The common difference is one term minus the one before it. Adding the same number to both terms cancels out when you subtract, so the gap between terms does not change.",
  },
  {
    id: "d5",
    classLevel: 10,
    subjectId: "science-10",
    chapterId: "life-processes",
    text: "After running fast, you breathe much faster for a while. Explain what is happening in your body and why.",
    concepts: [
      ["oxygen", "respiration", "energy"],
      ["carbon dioxide", "co2", "waste"],
      ["muscle", "muscles", "cells", "demand", "need more"],
    ],
    need: 2,
    sampleAnswer:
      "Your muscle cells need more energy, so they respire faster and need more oxygen. They also make more carbon dioxide, which must be removed. Breathing faster brings in oxygen and gets rid of the extra carbon dioxide.",
  },
  {
    id: "d6",
    classLevel: 10,
    subjectId: "maths-10",
    chapterId: "linear-equations",
    text: "Why does doing the same operation to both sides of an equation keep the equation true?",
    concepts: [
      ["balance", "balanced", "scale", "scales", "seesaw"],
      ["equal", "equality", "same value"],
      ["both sides", "each side", "either side"],
    ],
    need: 2,
    sampleAnswer:
      "An equation says two sides are equal, like a balanced scale. If you do the same thing to both sides, they stay equal, so the equation remains true.",
  },
  {
    id: "d7",
    classLevel: 12,
    subjectId: "physics-12",
    chapterId: "ray-optics",
    text: "Why does light bend towards the normal when it travels from air into glass, and how is this related to total internal reflection?",
    concepts: [
      ["slower", "speed", "decreases", "optically denser", "denser"],
      ["refraction", "bends", "normal"],
      ["critical angle", "total internal reflection"],
    ],
    need: 2,
    sampleAnswer:
      "Glass is optically denser than air, so the speed of light decreases and the ray bends towards the normal (refraction). When light travels in the reverse direction from denser glass to rarer air above the critical angle, it undergoes total internal reflection.",
  },
  {
    id: "d8",
    classLevel: 12,
    subjectId: "maths-12",
    chapterId: "calculus-continuity",
    text: "Give an example of a function that is continuous everywhere but not differentiable at a point, and explain why.",
    concepts: [
      ["modulus", "|x|", "absolute", "corner", "sharp"],
      ["continuous", "limit"],
      ["derivative", "slope", "tangent", "left", "right"],
    ],
    need: 2,
    sampleAnswer:
      "The modulus function f(x) = |x| is continuous at x = 0, but not differentiable at x = 0 because its graph has a sharp corner where the left-hand derivative (−1) does not equal the right-hand derivative (+1).",
  },
  {
    id: "d9",
    classLevel: 12,
    subjectId: "chemistry-12",
    chapterId: "chemical-kinetics",
    text: "Why does the half-life of a first-order reaction remain unchanged when the initial concentration of the reactant is doubled?",
    concepts: [
      ["independent", "does not depend", "no concentration", "constant"],
      ["0.693", "rate constant", "k"],
      ["first-order", "first order", "half-life"],
    ],
    need: 2,
    sampleAnswer:
      "For a first-order reaction, the half-life formula is t_1/2 = 0.693 / k, which depends only on the rate constant k and is completely independent of the initial reactant concentration.",
  },
];