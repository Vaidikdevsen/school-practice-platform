// Auto-patcher for backend types, Supabase configuration exports, and mock API interfaces.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mockServicePath = path.join(root, 'webapp', 'src', 'services', 'mockService.ts');
const supabaseAdminPath = path.join(root, 'webapp', 'src', 'config', 'supabaseAdmin.ts');

// 1. Ensure supabaseAdmin exports supabaseIsConfigured (aliasing backendSupabaseConfigured)
if (fs.existsSync(supabaseAdminPath)) {
  let adminSrc = fs.readFileSync(supabaseAdminPath, 'utf8');
  if (!adminSrc.includes('export const supabaseIsConfigured') && !adminSrc.includes('export function supabaseIsConfigured')) {
    adminSrc += '\nexport const supabaseIsConfigured = backendSupabaseConfigured;\n';
    fs.writeFileSync(supabaseAdminPath, adminSrc, 'utf8');
    console.log('[type-fix] Added export supabaseIsConfigured to backend/src/config/supabaseAdmin.ts.');
  }
}

// 1b. Ensure backend/src/lib/types.ts has chapterName, subjectName, totalMarks, questions
const typesPath = path.join(root, "webapp", "src", "lib", "types.ts");
if (fs.existsSync(typesPath)) {
  let typesSrc = fs.readFileSync(typesPath, "utf8");
  let modified = false;
  if (!typesSrc.includes("chapterName?: string;")) {
    typesSrc = typesSrc.replace("chapterId: string;", "chapterId: string;\n  chapterName?: string;");
    modified = true;
  }
  if (!typesSrc.includes("subjectName?: string;")) {
    typesSrc = typesSrc.replace("subjectId: string;", "subjectId: string;\n  subjectName?: string;");
    typesSrc = typesSrc.replace("questionIds: string[];", "questionIds: string[];\n  totalMarks?: number;\n  questions?: Question[];");
    modified = true;
  }
  if (!typesSrc.includes("text?: string;")) {
    typesSrc = typesSrc.replace("questionId: string;", "questionId: string;\n  text?: string;\n  chapterId?: string;\n  chapterName?: string;");
    typesSrc = typesSrc.replace("expected: string;", "expected: string;\n  explanation?: string;");
    modified = true;
  }
  if (modified) {
    fs.writeFileSync(typesPath, typesSrc, "utf8");
    console.log("[type-fix] Updated backend/src/lib/types.ts with extended properties.");
  }
}

// 1c. Ensure webapp/src/lib/types.ts has teacher role, section, subject, chapterName, subjectName, totalMarks, questions
const feTypesPath = path.join(root, "webapp", "src", "lib", "types.ts");
if (fs.existsSync(feTypesPath)) {
  let typesSrc = fs.readFileSync(feTypesPath, "utf8");
  let modified = false;
  if (typesSrc.includes('export type AppRole = "student";')) {
    typesSrc = typesSrc.replace('export type AppRole = "student";', 'export type AppRole = "student" | "teacher";');
    modified = true;
  }
  if (!typesSrc.includes("section?: string;")) {
    typesSrc = typesSrc.replace("regNo?: string;", "regNo?: string;\n  section?: string;\n  subject?: string;");
    modified = true;
  }
  if (!typesSrc.includes("chapterName?: string;")) {
    typesSrc = typesSrc.replace("chapterId: string;", "chapterId: string;\n  chapterName?: string;");
    modified = true;
  }
  if (!typesSrc.includes("subjectName?: string;")) {
    typesSrc = typesSrc.replace("subjectId: string;", "subjectId: string;\n  subjectName?: string;");
    typesSrc = typesSrc.replace("questionIds: string[];", "questionIds: string[];\n  totalMarks?: number;\n  questions?: Question[];");
    modified = true;
  }
  if (!typesSrc.includes("text?: string;")) {
    typesSrc = typesSrc.replace("questionId: string;", "questionId: string;\n  text?: string;\n  chapterId?: string;\n  chapterName?: string;");
    typesSrc = typesSrc.replace("expected: string;", "expected: string;\n  explanation?: string;");
    modified = true;
  }
  if (modified) {
    fs.writeFileSync(feTypesPath, typesSrc, "utf8");
    console.log("[type-fix] Updated webapp/src/lib/types.ts with extended properties.");
  }
}

// 2. Patch backend/src/services/mockService.ts
if (fs.existsSync(mockServicePath)) {
  let src = fs.readFileSync(mockServicePath, 'utf8');

  src = src.replace(/backendSupabaseConfigured as supabaseIsConfigured/g, 'supabaseIsConfigured');

  src = src
    .replace(
      /\.filter\(\(q\):\s*q\s+is\s+Question\s*=>\s*Boolean\(q\)\)/g,
      '.filter((q): q is NonNullable<typeof q> => Boolean(q))'
    )
    .replace(
      /\.filter\(\(item\):\s*item\s+is\s+QuestionResult\s*=>\s*item\s*!==\s*null\)/g,
      '.filter((item): item is NonNullable<typeof item> => item !== null)'
    );

  src = src.replace(
    /export async function listTests\(filters\?: \{\s*classLevel\?: 10 \| 12;\s*type\?: "mock" \| "revision";\s*\}\): Promise<Test\[\]>/,
    "export async function listTests(filters?: {\n  classLevel?: 10 | 12;\n  type?: \"mock\" | \"revision\";\n  subjectId?: string;\n}): Promise<Test[]>"
  );

  const additions = [];

  if (!src.includes('listMocks')) {
    if (src.includes('listTests')) {
      additions.push('export const listMocks = listTests;');
    } else {
      additions.push(`export async function listMocks() {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.from("tests").select("*").order("created_at", { ascending: false });
  if (error) throw new HttpError(500, error.message);
  return data ?? [];
}`);
    }
  }

  if (!src.includes('getMockById')) {
    if (src.includes('getTestById')) {
      additions.push('export const getMockById = getTestById;');
    } else {
      additions.push(`export async function getMockById(id: string) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.from("tests").select("*, questions(*)").eq("id", id).single();
  if (error || !data) throw new HttpError(404, "Test not found");
  return data;
}`);
    }
  }

  if (!src.includes('submitMockAttempt')) {
    if (src.includes('submitTestAttempt')) {
      additions.push('export const submitMockAttempt = submitTestAttempt;');
    } else {
      additions.push(`export async function submitMockAttempt(input: any) {
  return validateSubmissionInput(input);
}`);
    }
  }

  if (!src.includes('getAttemptById')) {
    additions.push(`export async function getAttemptById(userIdOrAttemptId: string, attemptIdOrIsAdmin?: string | boolean, isAdmin: boolean = false) {
  const supabase = getSupabaseAdmin();
  const attemptId = typeof attemptIdOrIsAdmin === "string" ? attemptIdOrIsAdmin : userIdOrAttemptId;
  const admin = typeof attemptIdOrIsAdmin === "boolean" ? attemptIdOrIsAdmin : Boolean(isAdmin);
  let query = supabase.from("test_attempts").select("*, test:tests(*)").eq("id", attemptId);
  if (!admin && typeof attemptIdOrIsAdmin === "string") query = query.eq("student_id", userIdOrAttemptId);
  const { data, error } = await query.single();
  if (error || !data) throw new HttpError(404, "Attempt not found");
  return data;
}`);
  }

  if (!src.includes('listAttempts')) {
    additions.push(`export async function listAttempts(userId: string, testId?: string) {
  const supabase = getSupabaseAdmin();
  let query = supabase.from("test_attempts").select("id, test_id, earned_marks, total_marks, percentage, correct_count, incorrect_count, unanswered_count, topic_breakdown, submitted_at").eq("student_id", userId).order("submitted_at", { ascending: false });
  if (testId) query = query.eq("test_id", testId);
  const { data, error } = await query;
  if (error) throw new HttpError(500, error.message);
  return data ?? [];
}`);
  }

  if (!src.includes('listSubjects')) {
    additions.push(`export async function listSubjects() {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.from("subjects").select("*").order("name", { ascending: true });
  if (error) throw new HttpError(500, error.message);
  return data ?? [];
}`);
  }

  if (!src.includes('getTestProgress')) {
    additions.push(`export async function getTestProgress(userId: string, testId: string) {
  const supabase = getSupabaseAdmin();
  const { data } = await supabase.from("test_progress").select("answers, current_question_index, updated_at").eq("student_id", userId).eq("test_id", testId).maybeSingle();
  return data ?? null;
}`);
  }

  if (!src.includes('saveTestProgress')) {
    additions.push(`export async function saveTestProgress(userId: string, testIdOrProgress: string | Record<string, any>, progressPayload?: any) {
  const supabase = getSupabaseAdmin();
  const testId = typeof testIdOrProgress === "string" ? testIdOrProgress : String(testIdOrProgress?.testId ?? "");
  const progress = typeof testIdOrProgress === "string" ? progressPayload : testIdOrProgress;
  const { error } = await supabase.from("test_progress").upsert({
    student_id: userId,
    test_id: testId,
    answers: progress?.answers ?? {},
    current_question_index: progress?.currentQuestionIndex ?? progress?.current_question_index ?? progress?.index ?? 0,
    expires_at: progress?.expiresAt ?? progress?.expires_at ?? new Date(Date.now() + 60 * 60_000).toISOString(),
    updated_at: new Date().toISOString(),
  });
  if (error) throw new HttpError(500, error.message);
  return { success: true };
}`);
  }

  if (!src.includes('clearTestProgress')) {
    additions.push(`export async function clearTestProgress(userId: string, testId: string) {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("test_progress").delete().eq("student_id", userId).eq("test_id", testId);
  if (error) throw new HttpError(500, error.message);
  return { success: true };
}`);
  }

  if (!src.includes('validateSubmissionInput')) {
    additions.push(`export function validateSubmissionInput(input: any) {
  if (!input || typeof input !== "object") return { ok: false, error: "Invalid submission payload." };
  const testId = typeof input.testId === "string" ? input.testId.trim() : "";
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(testId) && !testId.startsWith("sample-") && !testId.startsWith("test-")) {
    return { ok: false, error: "Valid testId is required." };
  }
  if (!input.answers || typeof input.answers !== "object" || Array.isArray(input.answers)) {
    return { ok: false, error: "Answers map is required." };
  }
  const answers = {};
  for (const [k, v] of Object.entries(input.answers)) {
    if (typeof v === "string") answers[k] = v;
    else if (typeof v === "number" || typeof v === "boolean") answers[k] = String(v);
  }
  return { ok: true, testId, answers };
}`);
  }

  if (additions.length > 0) {
    src += '\n\n// --- Auto-patched mock API exports ---\n' + additions.join('\n\n') + '\n';
  }

  fs.writeFileSync(mockServicePath, src, 'utf8');
  console.log('[type-fix] Successfully patched backend/src/services/mockService.ts for all required API exports.');
}
