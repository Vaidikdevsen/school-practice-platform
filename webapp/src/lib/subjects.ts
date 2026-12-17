/*
 * The CBSE subject list for Classes 10 and 12 in one place, so teacher pickers, paper folders and
 * Question of the Day all offer the same subjects.
 *
 * Class 10 follows the CBSE scheme of studies: Social Science is taught as four parts (History, Geography,
 * Political Science, Economics). Class 12 follows the three streams (Science, Commerce, Humanities) plus the
 * languages and skill subjects every stream can take.
 *
 * `slug` is the folder id used for papers and revision sheets. `name` is what people see.
 * Subjects that already existed keep their old slugs so existing papers and sheets still match.
 */

export type CbseSubject = { slug: string; name: string; group: string };

const CLASS_10: CbseSubject[] = [
  { slug: "maths", name: "Mathematics", group: "Core" },
  { slug: "science", name: "Science", group: "Core" },
  { slug: "social-science", name: "Social Science", group: "Core" },
  { slug: "history", name: "History", group: "Social Science" },
  { slug: "geography", name: "Geography", group: "Social Science" },
  { slug: "political-science", name: "Political Science", group: "Social Science" },
  { slug: "economics", name: "Economics", group: "Social Science" },
  { slug: "english", name: "English", group: "Languages" },
  { slug: "hindi", name: "Hindi", group: "Languages" },
  { slug: "sanskrit", name: "Sanskrit", group: "Languages" },
  { slug: "ai", name: "Artificial Intelligence", group: "Skill subjects" },
  { slug: "information-technology", name: "Information Technology", group: "Skill subjects" },
  { slug: "computer-applications", name: "Computer Applications", group: "Skill subjects" },
];

const CLASS_12: CbseSubject[] = [
  { slug: "english", name: "English Core", group: "Languages" },
  { slug: "hindi", name: "Hindi", group: "Languages" },
  { slug: "sanskrit", name: "Sanskrit", group: "Languages" },
  { slug: "mathematics", name: "Mathematics", group: "Science" },
  { slug: "physics", name: "Physics", group: "Science" },
  { slug: "chemistry", name: "Chemistry", group: "Science" },
  { slug: "biology", name: "Biology", group: "Science" },
  { slug: "computer-science", name: "Computer Science", group: "Science" },
  { slug: "informatics-practices", name: "Informatics Practices", group: "Science" },
  { slug: "accountancy", name: "Accountancy", group: "Commerce" },
  { slug: "business-studies", name: "Business Studies", group: "Commerce" },
  { slug: "economics", name: "Economics", group: "Commerce and Humanities" },
  { slug: "history", name: "History", group: "Humanities" },
  { slug: "geography", name: "Geography", group: "Humanities" },
  { slug: "political-science", name: "Political Science", group: "Humanities" },
  { slug: "psychology", name: "Psychology", group: "Humanities" },
  { slug: "sociology", name: "Sociology", group: "Humanities" },
  { slug: "physical-education", name: "Physical Education", group: "Other" },
  { slug: "home-science", name: "Home Science", group: "Other" },
  { slug: "legal-studies", name: "Legal Studies", group: "Other" },
];

export const SUBJECTS_BY_CLASS: Record<10 | 12, CbseSubject[]> = { 10: CLASS_10, 12: CLASS_12 };

/** Every distinct subject name, for pickers that are not tied to one class (teacher profile, Question of the Day). */
export const ALL_SUBJECT_NAMES: string[] = [
  ...new Set([...CLASS_10, ...CLASS_12].map((s) => s.name)),
];
