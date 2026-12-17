import fs from "node:fs";
import path from "node:path";
import {
  getSupabaseAdmin,
  HttpError,
  backendSupabaseConfigured,
} from "../config/supabaseAdmin";
import { requireAdminAccess } from "./adminUsers";
import { subjects as defaultSubjects, questions as defaultQuestions } from "../data/content";
import { dailyQuestions } from "../data/daily";
import { serverCache } from "../lib/serverCache";
import {
  asObject,
  fail,
  ok,
  toResponse,
  type BackendRequest,
  type BackendResponse,
} from "./http";

export type CurriculumChapter = {
  id: string;
  subject_id: string;
  subjectId: string;
  subject_code: string;
  subjectCode: string;
  subject_name: string;
  subjectName: string;
  class_level: 10 | 12;
  classLevel: 10 | 12;
  chapter_number: number;
  chapterNumber: number;
  display_order: number;
  displayOrder: number;
  chapter_title: string;
  chapterTitle: string;
  name: string;
  keywords: string[];
  questionCount?: number;
  revisionCount?: number;
};

export type CurriculumSubjectGroup = {
  id: string;
  subject_code: string;
  subjectCode: string;
  subject_name: string;
  subjectName: string;
  name: string;
  class_level: 10 | 12;
  classLevel: 10 | 12;
  chapters: CurriculumChapter[];
};

const CURRICULUM_STORE_PATH = path.join(
  process.cwd(),
  ".data",
  "curriculum-keywords.json"
);

type StoredCurriculumMeta = {
  keywordsByChapterId: Record<string, string[]>;
  customSubjects: Array<{
    id: string;
    class_level: 10 | 12;
    name: string;
    subject_code: string;
  }>;
  customChapters: Array<{
    id: string;
    subject_id: string;
    name: string;
    display_order: number;
    keywords: string[];
  }>;
  deletedChapterIds: string[];
};

let memoryMeta: StoredCurriculumMeta | null = null;

const DEFAULT_KEYWORDS_BY_CHAPTER: Record<string, string[]> = {
  "linear-equations": [
    "linear equation",
    "two variables",
    "elimination",
    "substitution",
    "consistent",
    "parallel lines",
    "intersecting",
  ],
  "arithmetic-progressions": [
    "arithmetic progression",
    "ap",
    "common difference",
    "nth term",
    "sum of first n terms",
    "an",
    "sn",
  ],
  "quadratic-equations": [
    "quadratic",
    "roots",
    "discriminant",
    "factorisation",
    "quadratic formula",
    "real roots",
    "equal roots",
  ],
  triangles: [
    "similar triangles",
    "bpt",
    "basic proportionality",
    "thales theorem",
    "pythagoras",
    "congruence",
  ],
  trigonometry: [
    "sin",
    "cos",
    "tan",
    "trigonometric ratios",
    "identities",
    "elevation",
    "depression",
    "complementary angles",
  ],
  "statistics-10": [
    "mean",
    "median",
    "mode",
    "grouped data",
    "ogive",
    "probability",
    "sample space",
  ],
  "chemical-reactions": [
    "balanced equation",
    "oxidation",
    "reduction",
    "redox",
    "displacement",
    "decomposition",
    "exothermic",
  ],
  "acids-bases-salts": [
    "ph scale",
    "indicator",
    "neutralisation",
    "bleaching powder",
    "baking soda",
    "washing soda",
    "plaster of paris",
  ],
  "life-processes": [
    "photosynthesis",
    "chlorophyll",
    "respiration",
    "digestion",
    "small intestine",
    "villi",
    "nephron",
    "xylem",
  ],
  light: [
    "reflection",
    "refraction",
    "snell law",
    "concave mirror",
    "convex lens",
    "focal length",
    "dioptre",
    "magnification",
  ],
  electricity: [
    "ohm law",
    "resistance",
    "resistivity",
    "series",
    "parallel",
    "joule heating",
    "electric power",
  ],
  "nationalism-india": [
    "non-cooperation",
    "civil disobedience",
    "dandi march",
    "rowlatt act",
    "jallianwala bagh",
    "mahatma gandhi",
    "swaraj",
  ],
  "resources-development": [
    "sustainable development",
    "alluvial soil",
    "black soil",
    "resource planning",
    "soil erosion",
    "conservation",
  ],
  "power-sharing": [
    "belgium",
    "sri lanka",
    "majoritarianism",
    "federalism",
    "coalition",
    "checks and balances",
  ],
  "development-economics": [
    "per capita income",
    "hdi",
    "human development index",
    "literacy rate",
    "infant mortality",
    "gdp",
  ],
  "reading-grammar-10": [
    "unseen passage",
    "tenses",
    "modals",
    "subject verb concord",
    "reported speech",
    "determiners",
  ],
  "first-flight-10": [
    "lencho",
    "nelson mandela",
    "dust of snow",
    "fire and ice",
    "anne frank",
    "poetic devices",
  ],
  "hindi-kritika-10": [
    "padbandh",
    "samas",
    "muhavare",
    "kshitij",
    "kritika",
    "patra lekhan",
    "anuched",
  ],
  "hindi-vyakaran-10": [
    "rachna ke aadhar par vakya",
    "vachya",
    "alankar",
    "vigyapan lekhan",
    "sandesh lekhan",
  ],
  "ai-project-cycle-10": [
    "problem scoping",
    "data acquisition",
    "data exploration",
    "modelling",
    "evaluation",
    "4ws canvas",
  ],
  "ai-nlp-cv-10": [
    "natural language processing",
    "tokenization",
    "stemming",
    "lemmatization",
    "tf-idf",
    "computer vision",
    "confusion matrix",
  ],
  "relations-functions": [
    "equivalence relation",
    "reflexive",
    "symmetric",
    "transitive",
    "bijective",
    "one-one",
    "onto",
  ],
  "matrices-determinants": [
    "matrix multiplication",
    "determinant",
    "adjoint",
    "inverse matrix",
    "singular matrix",
    "cramer rule",
  ],
  "calculus-continuity": [
    "continuity",
    "differentiability",
    "chain rule",
    "implicit differentiation",
    "maxima",
    "minima",
    "tangent",
  ],
  integrals: [
    "indefinite integral",
    "definite integral",
    "integration by parts",
    "partial fractions",
    "fundamental theorem",
  ],
  electrostatics: [
    "coulomb law",
    "electric field",
    "gauss law",
    "electric flux",
    "dipole",
    "capacitance",
    "equipotential",
  ],
  "current-electricity": [
    "drift velocity",
    "kirchhoff rules",
    "wheatstone bridge",
    "emf",
    "internal resistance",
    "potentiometer",
  ],
  "ray-optics": [
    "total internal reflection",
    "critical angle",
    "lens maker formula",
    "prism",
    "optical fibre",
    "microscope",
  ],
  "solutions-12": [
    "molarity",
    "molality",
    "mole fraction",
    "raoult law",
    "colligative properties",
    "van't hoff factor",
    "osmotic pressure",
  ],
  electrochemistry: [
    "nernst equation",
    "standard electrode potential",
    "kohlrausch law",
    "molar conductivity",
    "faraday laws",
    "galvanic cell",
  ],
  "chemical-kinetics": [
    "rate constant",
    "order of reaction",
    "molecularity",
    "half-life",
    "first-order",
    "arrhenius equation",
    "activation energy",
  ],
  "english-flamingo-12": [
    "the last lesson",
    "lost spring",
    "deep water",
    "my mother at sixty-six",
    "notice writing",
    "article writing",
  ],
  "hindi-aroh-12": [
    "aroh",
    "vitan",
    "jansenchar",
    "feature lekhan",
    "kavitavali",
    "bhaktin",
  ],
  "ai-capstone-12": [
    "design thinking",
    "train test split",
    "cross validation",
    "rmse",
    "mse",
    "neural networks",
    "generative ai",
  ],
  "sst-contemporary-12": [
    "cold war",
    "globalisation",
    "nation building",
    "planned development",
    "indian constitution",
  ],
};

// Complete CBSE Class 10 & 12 subjects so all 6 subject tabs (Maths, Science, Social Science, Hindi, English, AI) work seamlessly
const SEEDED_SUBJECTS: Array<{
  id: string;
  class_level: 10 | 12;
  subject_code: string;
  name: string;
  chapters: Array<{ id: string; name: string; display_order: number }>;
}> = [
  ...defaultSubjects.map((s) => ({
    id: s.id,
    class_level: s.classLevel,
    subject_code: s.id.replace(/-(10|12)$/, ""),
    name: s.name,
    chapters: s.chapters.map((c, idx) => ({
      id: c.id,
      name: c.name,
      display_order: idx + 1,
    })),
  })),
  {
    id: "hindi-10",
    class_level: 10,
    subject_code: "hindi",
    name: "Hindi",
    chapters: [
      { id: "hindi-kritika-10", name: "Kshitij & Kritika Gadya/Kavya", display_order: 1 },
      { id: "hindi-vyakaran-10", name: "Vyavaharik Vyakaran & Lekhan", display_order: 2 },
    ],
  },
  {
    id: "ai-10",
    class_level: 10,
    subject_code: "ai",
    name: "AI",
    chapters: [
      { id: "ai-project-cycle-10", name: "AI Project Cycle & Ethics", display_order: 1 },
      { id: "ai-nlp-cv-10", name: "Natural Language Processing & Evaluation", display_order: 2 },
    ],
  },
  {
    id: "social-science-12",
    class_level: 12,
    subject_code: "social-science",
    name: "Social Science",
    chapters: [
      { id: "sst-contemporary-12", name: "Contemporary World & Indian Politics", display_order: 1 },
    ],
  },
  {
    id: "english-12",
    class_level: 12,
    subject_code: "english",
    name: "English",
    chapters: [
      { id: "english-flamingo-12", name: "Flamingo & Vistas Core Literature", display_order: 1 },
    ],
  },
  {
    id: "hindi-12",
    class_level: 12,
    subject_code: "hindi",
    name: "Hindi",
    chapters: [
      { id: "hindi-aroh-12", name: "Aroh, Vitan & Abhivyakti Aur Madhyam", display_order: 1 },
    ],
  },
  {
    id: "ai-12",
    class_level: 12,
    subject_code: "ai",
    name: "AI",
    chapters: [
      { id: "ai-capstone-12", name: "Capstone Project, Data Science & Neural Networks", display_order: 1 },
    ],
  },
];

function loadCurriculumMeta(): StoredCurriculumMeta {
  if (memoryMeta) return memoryMeta;
  try {
    if (fs.existsSync(CURRICULUM_STORE_PATH)) {
      const raw = fs.readFileSync(CURRICULUM_STORE_PATH, "utf8");
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        memoryMeta = {
          keywordsByChapterId: {
            ...DEFAULT_KEYWORDS_BY_CHAPTER,
            ...(parsed.keywordsByChapterId ?? {}),
          },
          customSubjects: Array.isArray(parsed.customSubjects)
            ? parsed.customSubjects
            : [],
          customChapters: Array.isArray(parsed.customChapters)
            ? parsed.customChapters
            : [],
          deletedChapterIds: Array.isArray(parsed.deletedChapterIds)
            ? parsed.deletedChapterIds
            : [],
        };
        return memoryMeta;
      }
    }
  } catch {
    // ignore read errors
  }
  memoryMeta = {
    keywordsByChapterId: { ...DEFAULT_KEYWORDS_BY_CHAPTER },
    customSubjects: [],
    customChapters: [],
    deletedChapterIds: [],
  };
  return memoryMeta;
}

function saveCurriculumMeta(meta: StoredCurriculumMeta) {
  memoryMeta = meta;
  serverCache.invalidateByTags("curriculum", "mocks");
  try {
    fs.mkdirSync(path.dirname(CURRICULUM_STORE_PATH), { recursive: true });
    fs.writeFileSync(CURRICULUM_STORE_PATH, JSON.stringify(meta, null, 2), "utf8");
  } catch {
    // ignore write errors
  }
}

export function getCustomChapterKeywordsMap(): Record<string, string[]> {
  return loadCurriculumMeta().keywordsByChapterId;
}

export function getCustomChaptersList() {
  return loadCurriculumMeta().customChapters;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeSubjectCode(subjectIdOrName: string): string {
  const clean = subjectIdOrName.replace(/-(10|12)$/i, "").toLowerCase().trim();
  if (clean === "mathematics" || clean === "math" || clean === "maths") return "maths";
  if (
    clean === "science" ||
    clean === "physics" ||
    clean === "chemistry" ||
    clean === "biology"
  ) {
    return clean;
  }
  if (
    clean === "social-science" ||
    clean === "social science" ||
    clean === "sst" ||
    clean === "humanities"
  ) {
    return "social-science";
  }
  if (clean === "artificial intelligence" || clean === "ai") return "ai";
  return slugify(clean) || "general";
}

function parseKeywords(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return Array.from(
      new Set(
        raw
          .map((k) => String(k ?? "").trim())
          .filter((k) => k.length > 0)
      )
    );
  }
  if (typeof raw === "string") {
    return Array.from(
      new Set(
        raw
          .split(",")
          .map((k) => k.trim())
          .filter((k) => k.length > 0)
      )
    );
  }
  return [];
}

/**
 * Fetches all subjects and chapters grouped by class_level (10, 12) and subject.
 */
export async function listCurriculum(filters?: {
  classLevel?: 10 | 12;
  subject?: string;
}): Promise<{
  subjects: CurriculumSubjectGroup[];
  chapters: CurriculumChapter[];
  byClass: { "10": CurriculumSubjectGroup[]; "12": CurriculumSubjectGroup[] };
}> {
  const cacheKey = `curriculum:list:${filters?.classLevel ?? "all"}:${(filters?.subject ?? "all").toLowerCase()}`;
  return serverCache.getOrFetch(
    cacheKey,
    async () => listCurriculumUncached(filters),
    { ttlMs: 180_000, staleWhileRevalidateMs: 300_000, tags: ["curriculum", "mocks"] }
  );
}

async function listCurriculumUncached(filters?: {
  classLevel?: 10 | 12;
  subject?: string;
}): Promise<{
  subjects: CurriculumSubjectGroup[];
  chapters: CurriculumChapter[];
  byClass: { "10": CurriculumSubjectGroup[]; "12": CurriculumSubjectGroup[] };
}> {
  const meta = loadCurriculumMeta();
  const deletedSet = new Set(meta.deletedChapterIds);

  const subjectMap = new Map<
    string,
    {
      id: string;
      class_level: 10 | 12;
      subject_code: string;
      name: string;
      chapters: Map<
        string,
        { id: string; name: string; display_order: number }
      >;
    }
  >();

  // 1. Seed with defaults + customSubjects
  for (const s of SEEDED_SUBJECTS) {
    const chapMap = new Map<
      string,
      { id: string; name: string; display_order: number }
    >();
    for (const c of s.chapters) {
      if (!deletedSet.has(c.id)) {
        chapMap.set(c.id, { ...c });
      }
    }
    subjectMap.set(s.id, {
      id: s.id,
      class_level: s.class_level,
      subject_code: s.subject_code,
      name: s.name,
      chapters: chapMap,
    });
  }

  for (const cs of meta.customSubjects) {
    if (!subjectMap.has(cs.id)) {
      subjectMap.set(cs.id, {
        id: cs.id,
        class_level: cs.class_level,
        subject_code: cs.subject_code || normalizeSubjectCode(cs.name),
        name: cs.name,
        chapters: new Map(),
      });
    } else {
      const existing = subjectMap.get(cs.id)!;
      existing.name = cs.name || existing.name;
    }
  }

  for (const cc of meta.customChapters) {
    if (deletedSet.has(cc.id)) continue;
    const sub = subjectMap.get(cc.subject_id);
    if (sub) {
      sub.chapters.set(cc.id, {
        id: cc.id,
        name: cc.name,
        display_order: cc.display_order,
      });
    }
  }

  // 2. Merge live rows from Supabase public.subjects and public.chapters when configured
  if (backendSupabaseConfigured) {
    try {
      const db = getSupabaseAdmin();
      const [subRes, chapRes] = await Promise.all([
        db
          .from("subjects")
          .select("id, class_level, name")
          .order("class_level", { ascending: true })
          .order("name", { ascending: true }),
        db
          .from("chapters")
          .select("id, subject_id, name, display_order")
          .order("display_order", { ascending: true }),
      ]);

      if (!subRes.error && Array.isArray(subRes.data)) {
        for (const r of subRes.data) {
          const id = String(r.id);
          const cls = (Number(r.class_level) === 12 ? 12 : 10) as 10 | 12;
          const name = String(r.name);
          const existing = subjectMap.get(id);
          if (existing) {
            existing.name = name;
            existing.class_level = cls;
          } else {
            subjectMap.set(id, {
              id,
              class_level: cls,
              subject_code: normalizeSubjectCode(id),
              name,
              chapters: new Map(),
            });
          }
        }
      }

      if (!chapRes.error && Array.isArray(chapRes.data)) {
        for (const c of chapRes.data) {
          const cId = String(c.id);
          if (deletedSet.has(cId)) continue;
          const sId = String(c.subject_id);
          const sub = subjectMap.get(sId);
          if (sub) {
            sub.chapters.set(cId, {
              id: cId,
              name: String(c.name),
              display_order: Number(c.display_order ?? sub.chapters.size + 1),
            });
          }
        }
      }
    } catch (err) {
      console.warn("listCurriculum Supabase merge warning:", err);
    }
  }

  // Count sample/custom questions per chapter
  const questionCountMap = new Map<string, number>();
  for (const q of defaultQuestions) {
    questionCountMap.set(q.chapterId, (questionCountMap.get(q.chapterId) ?? 0) + 1);
  }
  for (const dq of dailyQuestions) {
    questionCountMap.set(dq.chapterId, (questionCountMap.get(dq.chapterId) ?? 0) + 1);
  }

  const allGroups: CurriculumSubjectGroup[] = [];
  const allChapters: CurriculumChapter[] = [];

  for (const sub of subjectMap.values()) {
    const sortedChaps = Array.from(sub.chapters.values()).sort(
      (a, b) => a.display_order - b.display_order || a.name.localeCompare(b.name)
    );

    const chapters: CurriculumChapter[] = sortedChaps.map((ch, idx) => {
      const orderNum = ch.display_order > 0 ? ch.display_order : idx + 1;
      const keywords =
        meta.keywordsByChapterId[ch.id] ??
        DEFAULT_KEYWORDS_BY_CHAPTER[ch.id] ??
        ch.name
          .toLowerCase()
          .split(/[^a-z0-9]+/)
          .filter((w) => w.length >= 3);

      const item: CurriculumChapter = {
        id: ch.id,
        subject_id: sub.id,
        subjectId: sub.id,
        subject_code: sub.subject_code,
        subjectCode: sub.subject_code,
        subject_name: sub.name,
        subjectName: sub.name,
        class_level: sub.class_level,
        classLevel: sub.class_level,
        chapter_number: orderNum,
        chapterNumber: orderNum,
        display_order: orderNum,
        displayOrder: orderNum,
        chapter_title: ch.name,
        chapterTitle: ch.name,
        name: ch.name,
        keywords,
        questionCount: questionCountMap.get(ch.id) ?? 0,
      };
      allChapters.push(item);
      return item;
    });

    allGroups.push({
      id: sub.id,
      subject_code: sub.subject_code,
      subjectCode: sub.subject_code,
      subject_name: sub.name,
      subjectName: sub.name,
      name: sub.name,
      class_level: sub.class_level,
      classLevel: sub.class_level,
      chapters,
    });
  }

  let filteredGroups = allGroups;
  if (filters?.classLevel === 10 || filters?.classLevel === 12) {
    filteredGroups = filteredGroups.filter(
      (g) => g.class_level === filters.classLevel
    );
  }
  if (filters?.subject && filters.subject.trim() && filters.subject !== "all") {
    const target = filters.subject.trim().toLowerCase();
    filteredGroups = filteredGroups.filter(
      (g) =>
        g.id.toLowerCase() === target ||
        g.subject_code.toLowerCase() === target ||
        g.subject_name.toLowerCase() === target ||
        (target === "maths" &&
          (g.subject_code === "maths" ||
            g.subject_name.toLowerCase().includes("math"))) ||
        (target === "science" &&
          (g.subject_code === "science" ||
            g.subject_code === "physics" ||
            g.subject_code === "chemistry"))
    );
  }

  const filteredChapters = filteredGroups.flatMap((g) => g.chapters);

  return {
    subjects: filteredGroups,
    chapters: filteredChapters,
    byClass: {
      "10": allGroups.filter((g) => g.class_level === 10),
      "12": allGroups.filter((g) => g.class_level === 12),
    },
  };
}

/**
 * Inserts a new subject or chapter (`class_level`, `subject_code`, `subject_name`,
 * `chapter_number`, `chapter_title`, and syllabus `keywords`).
 */
export async function createCurriculumEntry(input: {
  classLevel: 10 | 12;
  subjectId?: string;
  subjectCode?: string;
  subjectName?: string;
  chapterId?: string;
  chapterNumber?: number;
  chapterTitle?: string;
  keywords?: string[];
}): Promise<{
  ok: true;
  subjectId: string;
  chapter?: CurriculumChapter;
}> {
  const classLevel: 10 | 12 = Number(input.classLevel) === 12 ? 12 : 10;
  const rawSubjectCode = (
    input.subjectCode ||
    input.subjectId ||
    input.subjectName ||
    "maths"
  ).trim();
  const subjectCode = normalizeSubjectCode(rawSubjectCode);
  const subjectId =
    input.subjectId && input.subjectId.trim()
      ? input.subjectId.trim()
      : `${subjectCode}-${classLevel}`;
  const subjectName = (
    input.subjectName ||
    rawSubjectCode.replace(/-(10|12)$/i, "") ||
    "Subject"
  ).trim();

  const meta = loadCurriculumMeta();

  // Ensure subject exists in customSubjects & DB
  const existingSubIdx = meta.customSubjects.findIndex((s) => s.id === subjectId);
  if (existingSubIdx === -1) {
    meta.customSubjects.push({
      id: subjectId,
      class_level: classLevel,
      name: subjectName,
      subject_code: subjectCode,
    });
  } else {
    meta.customSubjects[existingSubIdx].name = subjectName;
  }

  if (backendSupabaseConfigured) {
    const db = getSupabaseAdmin();
    const { error: subErr } = await db.from("subjects").upsert({
      id: subjectId,
      class_level: classLevel,
      name: subjectName,
    });
    if (subErr) {
      throw new HttpError(500, `Failed to save subject: ${subErr.message}`);
    }
  }

  // If chapterTitle was provided, insert the chapter as well
  const chapterTitle = (input.chapterTitle ?? "").trim();
  if (!chapterTitle) {
    saveCurriculumMeta(meta);
    return { ok: true, subjectId };
  }

  const chapterId =
    (input.chapterId && input.chapterId.trim()) ||
    slugify(chapterTitle) ||
    `chapter-${Date.now()}`;
  const chapterNumber =
    typeof input.chapterNumber === "number" &&
    Number.isFinite(input.chapterNumber) &&
    input.chapterNumber > 0
      ? Math.round(input.chapterNumber)
      : 1;
  const keywords =
    input.keywords && input.keywords.length > 0
      ? input.keywords
      : chapterTitle
          .toLowerCase()
          .split(/[^a-z0-9]+/)
          .filter((w) => w.length >= 3);

  meta.deletedChapterIds = meta.deletedChapterIds.filter((id) => id !== chapterId);
  meta.keywordsByChapterId[chapterId] = keywords;

  const existingChapIdx = meta.customChapters.findIndex((c) => c.id === chapterId);
  if (existingChapIdx !== -1) {
    meta.customChapters[existingChapIdx] = {
      id: chapterId,
      subject_id: subjectId,
      name: chapterTitle,
      display_order: chapterNumber,
      keywords,
    };
  } else {
    meta.customChapters.push({
      id: chapterId,
      subject_id: subjectId,
      name: chapterTitle,
      display_order: chapterNumber,
      keywords,
    });
  }
  saveCurriculumMeta(meta);

  if (backendSupabaseConfigured) {
    const db = getSupabaseAdmin();
    const { error: chapErr } = await db.from("chapters").upsert({
      id: chapterId,
      subject_id: subjectId,
      name: chapterTitle,
      display_order: chapterNumber,
    });
    if (chapErr) {
      throw new HttpError(500, `Failed to save chapter: ${chapErr.message}`);
    }
  }

  return {
    ok: true,
    subjectId,
    chapter: {
      id: chapterId,
      subject_id: subjectId,
      subjectId,
      subject_code: subjectCode,
      subjectCode,
      subject_name: subjectName,
      subjectName,
      class_level: classLevel,
      classLevel,
      chapter_number: chapterNumber,
      chapterNumber,
      display_order: chapterNumber,
      displayOrder: chapterNumber,
      chapter_title: chapterTitle,
      chapterTitle,
      name: chapterTitle,
      keywords,
    },
  };
}

/**
 * Updates chapter title, chapter_number (display_order), or syllabus-matching keywords.
 */
export async function updateCurriculumChapter(input: {
  id: string;
  subjectId?: string;
  chapterTitle?: string;
  chapterNumber?: number;
  keywords?: string[];
}): Promise<CurriculumChapter> {
  const chapterId = (input.id || "").trim();
  if (!chapterId) throw new HttpError(400, "Chapter ID is required.");

  const current = await listCurriculum();
  const existing = current.chapters.find((c) => c.id === chapterId);
  if (!existing && !input.subjectId) {
    throw new HttpError(404, "Chapter not found.");
  }

  const nextTitle =
    input.chapterTitle !== undefined && input.chapterTitle.trim()
      ? input.chapterTitle.trim()
      : existing?.chapter_title ?? chapterId;

  const nextNumber =
    typeof input.chapterNumber === "number" &&
    Number.isFinite(input.chapterNumber) &&
    input.chapterNumber > 0
      ? Math.round(input.chapterNumber)
      : existing?.chapter_number ?? 1;

  const nextKeywords =
    input.keywords !== undefined
      ? input.keywords
      : existing?.keywords ?? [];

  const subjectId = input.subjectId || existing?.subject_id || "maths-10";
  const classLevel = existing?.class_level ?? (subjectId.endsWith("-12") ? 12 : 10);
  const subjectCode = existing?.subject_code ?? normalizeSubjectCode(subjectId);
  const subjectName = existing?.subject_name ?? subjectId;

  const meta = loadCurriculumMeta();
  meta.keywordsByChapterId[chapterId] = nextKeywords;

  const customIdx = meta.customChapters.findIndex((c) => c.id === chapterId);
  if (customIdx !== -1) {
    meta.customChapters[customIdx] = {
      id: chapterId,
      subject_id: subjectId,
      name: nextTitle,
      display_order: nextNumber,
      keywords: nextKeywords,
    };
  } else {
    meta.customChapters.push({
      id: chapterId,
      subject_id: subjectId,
      name: nextTitle,
      display_order: nextNumber,
      keywords: nextKeywords,
    });
  }
  saveCurriculumMeta(meta);

  if (backendSupabaseConfigured) {
    const db = getSupabaseAdmin();
    // Ensure parent subject exists first
    await db
      .from("subjects")
      .upsert({ id: subjectId, class_level: classLevel, name: subjectName });

    const { error } = await db.from("chapters").upsert({
      id: chapterId,
      subject_id: subjectId,
      name: nextTitle,
      display_order: nextNumber,
    });
    if (error) {
      throw new HttpError(500, `Failed to update chapter: ${error.message}`);
    }
  }

  return {
    id: chapterId,
    subject_id: subjectId,
    subjectId,
    subject_code: subjectCode,
    subjectCode,
    subject_name: subjectName,
    subjectName,
    class_level: classLevel,
    classLevel,
    chapter_number: nextNumber,
    chapterNumber: nextNumber,
    display_order: nextNumber,
    displayOrder: nextNumber,
    chapter_title: nextTitle,
    chapterTitle: nextTitle,
    name: nextTitle,
    keywords: nextKeywords,
  };
}

/**
 * Deletes a chapter safely after checking if mock tests or revision sheets reference it.
 */
export async function deleteCurriculumChapter(
  chapterIdRaw: string,
  force = false
): Promise<{ ok: true; deletedId: string }> {
  const chapterId = (chapterIdRaw || "").trim();
  if (!chapterId) throw new HttpError(400, "Chapter ID is required.");

  // Check references in Supabase (questions, revision_sheets, daily_questions)
  if (backendSupabaseConfigured && !force) {
    const db = getSupabaseAdmin();
    const [qCheck, revCheck] = await Promise.all([
      db
        .from("questions")
        .select("id", { count: "exact", head: true })
        .eq("chapter_id", chapterId),
      db
        .from("revision_sheets")
        .select("id", { count: "exact", head: true })
        .eq("chapter_slug", chapterId),
    ]);

    const qCount = qCheck.count ?? 0;
    const revCount = revCheck.count ?? 0;
    if (qCount > 0 || revCount > 0) {
      throw new HttpError(
        409,
        `Cannot delete chapter "${chapterId}" because it is referenced by ${qCount} mock test question(s) and ${revCount} revision sheet(s). Unlink or delete those items first, or confirm force delete.`
      );
    }
  }

  const meta = loadCurriculumMeta();
  if (!meta.deletedChapterIds.includes(chapterId)) {
    meta.deletedChapterIds.push(chapterId);
  }
  meta.customChapters = meta.customChapters.filter((c) => c.id !== chapterId);
  delete meta.keywordsByChapterId[chapterId];
  saveCurriculumMeta(meta);

  if (backendSupabaseConfigured) {
    const db = getSupabaseAdmin();
    const { error } = await db.from("chapters").delete().eq("id", chapterId);
    if (error) {
      throw new HttpError(500, `Failed to delete chapter: ${error.message}`);
    }
  }

  return { ok: true, deletedId: chapterId };
}

/**
 * Handler for /api/admin/curriculum (GET, POST, PUT, PATCH, DELETE)
 */
export async function handleAdminCurriculum(
  req: BackendRequest
): Promise<BackendResponse> {
  try {
    await requireAdminAccess(req);
    const method = req.method.toUpperCase();
    const body = asObject(req.body);

    if (method === "GET") {
      const rawClass =
        req.query?.class_level ?? req.query?.classLevel ?? req.query?.class;
      const classLevel =
        Number(rawClass) === 10 || Number(rawClass) === 12
          ? (Number(rawClass) as 10 | 12)
          : undefined;
      const subject = req.query?.subject ?? req.query?.subject_code;

      const data = await listCurriculum({ classLevel, subject });
      return ok(data);
    }

    if (method === "POST") {
      const rawClass =
        body.class_level ?? body.classLevel ?? req.query?.class_level ?? 10;
      const classNum = Number(rawClass);
      if (classNum !== 10 && classNum !== 12) {
        return fail(400, "Class level must be 10 or 12.");
      }

      const subjectId =
        typeof body.subject_id === "string"
          ? body.subject_id
          : typeof body.subjectId === "string"
          ? body.subjectId
          : undefined;
      const subjectCode =
        typeof body.subject_code === "string"
          ? body.subject_code
          : typeof body.subjectCode === "string"
          ? body.subjectCode
          : undefined;
      const subjectName =
        typeof body.subject_name === "string"
          ? body.subject_name
          : typeof body.subjectName === "string"
          ? body.subjectName
          : undefined;
      const chapterId =
        typeof body.chapter_id === "string"
          ? body.chapter_id
          : typeof body.chapterId === "string"
          ? body.chapterId
          : typeof body.id === "string"
          ? body.id
          : undefined;
      const chapterTitle =
        typeof body.chapter_title === "string"
          ? body.chapter_title
          : typeof body.chapterTitle === "string"
          ? body.chapterTitle
          : typeof body.name === "string"
          ? body.name
          : undefined;
      const rawChapterNumber =
        body.chapter_number ?? body.chapterNumber ?? body.display_order ?? body.displayOrder;
      const chapterNumber =
        rawChapterNumber !== undefined ? Number(rawChapterNumber) : undefined;
      const keywords = parseKeywords(body.keywords);

      if (!subjectCode && !subjectName && !subjectId) {
        return fail(400, "Subject code or name is required.");
      }

      const created = await createCurriculumEntry({
        classLevel: classNum as 10 | 12,
        subjectId,
        subjectCode,
        subjectName,
        chapterId,
        chapterNumber,
        chapterTitle,
        keywords,
      });

      const curriculum = await listCurriculum();
      return ok({ ...created, ...curriculum }, 201);
    }

    if (method === "PUT" || method === "PATCH") {
      const id = String(
        body.id ?? body.chapter_id ?? body.chapterId ?? req.query?.id ?? ""
      ).trim();
      if (!id) return fail(400, "Chapter ID is required.");

      const subjectId =
        typeof body.subject_id === "string"
          ? body.subject_id
          : typeof body.subjectId === "string"
          ? body.subjectId
          : undefined;
      const chapterTitle =
        typeof body.chapter_title === "string"
          ? body.chapter_title
          : typeof body.chapterTitle === "string"
          ? body.chapterTitle
          : typeof body.name === "string"
          ? body.name
          : undefined;
      const rawNumber =
        body.chapter_number ??
        body.chapterNumber ??
        body.display_order ??
        body.displayOrder;
      const chapterNumber =
        rawNumber !== undefined ? Number(rawNumber) : undefined;
      const keywords =
        body.keywords !== undefined ? parseKeywords(body.keywords) : undefined;

      const chapter = await updateCurriculumChapter({
        id,
        subjectId,
        chapterTitle,
        chapterNumber,
        keywords,
      });

      const curriculum = await listCurriculum();
      return ok({ ok: true, chapter, ...curriculum });
    }

    if (method === "DELETE") {
      const id = String(
        req.query?.id ??
          req.query?.chapterId ??
          req.query?.chapter_id ??
          body.id ??
          body.chapterId ??
          body.chapter_id ??
          ""
      ).trim();
      if (!id) return fail(400, "Chapter ID is required.");

      const force =
        req.query?.force === "true" ||
        body.force === true ||
        body.force === "true";

      const res = await deleteCurriculumChapter(id, force);
      const curriculum = await listCurriculum();
      return ok({ ...res, ...curriculum });
    }

    return fail(405, "Method not allowed.");
  } catch (err) {
    return toResponse(err);
  }
}
