import { hasAdminSession } from "../config/adminKey";
import { closeSession } from "./mockSession";
import {
  bearerToken,
  HttpError,
  isDevShortcutAllowed,
  supabaseIsConfigured,
  verifyStudentToken,
} from "../config/supabaseAdmin";
import {
  clearTestProgress,
  createMockTest,
  deleteMockTest,
  getAttemptById,
  getMockById,
  getTestProgress,
  listAttempts,
  listMocks,
  listSubjects,
  saveTestProgress,
  submitMockAttempt,
  validateCreateMockInput,
  validateSubmissionInput,
} from "../services/mockService";
import {
  asObject,
  authenticate,
  fail,
  ok,
  okPrivateRead,
  okPublicRead,
  toResponse,
  type BackendRequest,
  type BackendResponse,
} from "./http";

async function requireTeacherOrAdmin(req: BackendRequest): Promise<{ userId: string }> {
  if (hasAdminSession(req.headers["cookie"])) {
    return { userId: "admin-key" };
  }
  const token = bearerToken(req.headers["authorization"]);
  if (
    token &&
    isDevShortcutAllowed() &&
    (token === "admin" ||
      token === "009" ||
      token === "dev-admin-009" ||
      token === "admin-key" ||
      token === "teacher")
  ) {
    return { userId: token === "teacher" ? "teacher" : "admin" };
  }
  if (token && supabaseIsConfigured) {
    const user = await verifyStudentToken(token);
    if (user.role !== "teacher" && user.role !== "admin") {
      throw new HttpError(403, "Only teachers and admins can upload or manage mock tests.");
    }
    return { userId: user.userId };
  }
  // Fail closed: a missing service-role key must not hand out teacher rights.
  if (!supabaseIsConfigured) {
    throw new HttpError(503, "Backend database is not configured.");
  }
  throw new HttpError(401, "Sign in as a teacher or admin to upload mock tests.");
}

async function resolveStudentOrDemoUser(req: BackendRequest): Promise<{ userId: string }> {
  const token = bearerToken(req.headers["authorization"]);
  if (token && supabaseIsConfigured) {
    const user = await verifyStudentToken(token);
    return { userId: user.userId };
  }
  if (!supabaseIsConfigured && isDevShortcutAllowed()) {
    return { userId: "local-student" };
  }
  if (!supabaseIsConfigured) {
    throw new HttpError(503, "Backend database is not configured.");
  }
  const user = await authenticate(req);
  return { userId: user.userId };
}

/**
 * GET / POST /api/mocks
 * GET lists published mock and revision tests from the database (plus syllabus subjects/chapters).
 * POST allows a teacher or admin to upload a new mock test for all students of a class (10 or 12).
 */
export async function handleMocks(req: BackendRequest): Promise<BackendResponse> {
  try {
    if (req.method === "GET") {
      const rawClass = req.query?.classLevel ? Number(req.query.classLevel) : undefined;
      const classLevel = rawClass === 10 || rawClass === 12 ? rawClass : undefined;
      const rawType = req.query?.type;
      const type = rawType === "mock" || rawType === "revision" ? rawType : undefined;
      const subjectId = req.query?.subjectId?.trim() || undefined;

      const [tests, subjects] = await Promise.all([
        listMocks({ classLevel, type, subjectId }),
        listSubjects(),
      ]);

      return okPublicRead({ tests, subjects });
    }

    if (req.method === "POST") {
      await requireTeacherOrAdmin(req);
      const body = asObject(req.body);
      const parsed = validateCreateMockInput(body);
      if (!parsed.ok) return fail(400, parsed.error);

      const test = await createMockTest(parsed.value);
      return ok({ test }, 201);
    }

    return fail(405, "Method not allowed.");
  } catch (err) {
    return toResponse(err);
  }
}

/**
 * GET / DELETE /api/mocks/[testId]
 * GET fetches a single test with its ordered public questions (without answer keys).
 * DELETE allows a teacher or admin to delete a mock test.
 */
export async function handleMockById(
  req: BackendRequest,
  testIdParam?: string
): Promise<BackendResponse> {
  try {
    const testId = (testIdParam ?? req.query?.testId)?.trim();
    if (!testId) return fail(400, "Test ID is required.");

    if (req.method === "GET") {
      const test = await getMockById(testId);
      return okPrivateRead({ test });
    }

    if (req.method === "DELETE") {
      await requireTeacherOrAdmin(req);
      await deleteMockTest(testId);
      return ok({ ok: true });
    }

    return fail(405, "Method not allowed.");
  } catch (err) {
    return toResponse(err);
  }
}

/**
 * POST /api/mocks/[testId]/submit
 * Scores a student's test submission on the server (including AI grading for subjective questions)
 * and saves the attempt & answers to the database.
 */
export async function handleMockSubmit(
  req: BackendRequest,
  testIdParam?: string
): Promise<BackendResponse> {
  try {
    if (req.method !== "POST") return fail(405, "Method not allowed.");
    const { userId } = await resolveStudentOrDemoUser(req);
    const body = asObject(req.body);
    const parsed = validateSubmissionInput({
      testId: testIdParam ?? body.testId,
      answers: body.answers,
    });
    if (!parsed.ok) return fail(400, parsed.error);

    const customTest =
      !supabaseIsConfigured && body.customTest && typeof body.customTest === "object"
        ? (body.customTest as { test?: any; questions?: any[] })
        : undefined;

    const attempt = await submitMockAttempt(userId, parsed.testId, parsed.answers, customTest);
    await closeSession(userId, parsed.testId);
    return ok({ attempt }, 201);
  } catch (err) {
    return toResponse(err);
  }
}

/**
 * GET / POST /api/results
 * GET lists all submitted test attempts for the signed-in student.
 * POST scores and records a new test attempt (`{ testId, answers }`).
 */
export async function handleResults(req: BackendRequest): Promise<BackendResponse> {
  try {
    if (req.method === "GET") {
      const user = await authenticate(req);
      const attempts = await listAttempts(user.userId);
      return okPrivateRead({ attempts });
    }

    if (req.method === "POST") {
      const { userId } = await resolveStudentOrDemoUser(req);
      const body = asObject(req.body);
      const parsed = validateSubmissionInput({
        testId: body.testId,
        answers: body.answers,
      });
      if (!parsed.ok) return fail(400, parsed.error);
      const attempt = await submitMockAttempt(userId, parsed.testId, parsed.answers);
      return ok({ attempt }, 201);
    }

    return fail(405, "Method not allowed.");
  } catch (err) {
    return toResponse(err);
  }
}

/**
 * GET /api/results/[attemptId]
 * Fetches a single submitted test attempt and its detailed per-question breakdown.
 */
export async function handleResultById(
  req: BackendRequest,
  attemptIdParam?: string
): Promise<BackendResponse> {
  try {
    if (req.method !== "GET") return fail(405, "Method not allowed.");
    const user = await authenticate(req);
    const attemptId = (attemptIdParam ?? req.query?.attemptId)?.trim();
    if (!attemptId) return fail(400, "Attempt ID is required.");
    const attempt = await getAttemptById(
      user.userId,
      attemptId,
      user.role === "admin" || user.role === "teacher"
    );
    return okPrivateRead({ attempt });
  } catch (err) {
    return toResponse(err);
  }
}

/**
 * GET / PUT / POST / DELETE /api/mocks/progress
 * Manages in-progress test state in `public.test_progress`.
 */
export async function handleMockProgress(req: BackendRequest): Promise<BackendResponse> {
  try {
    const user = await authenticate(req);

    switch (req.method) {
      case "GET": {
        const testId = req.query?.testId?.trim();
        if (!testId) return fail(400, "Test ID is required.");
        const progress = await getTestProgress(user.userId, testId);
        return okPrivateRead({ progress });
      }
      case "PUT":
      case "POST": {
        const body = asObject(req.body);
        const rawTestId = typeof body.testId === "string" ? body.testId : req.query?.testId;
        const testId = rawTestId?.trim();
        if (!testId) return fail(400, "Test ID is required.");
        const progress = await saveTestProgress(user.userId, testId, body);
        return ok({ progress });
      }
      case "DELETE": {
        const body = asObject(req.body);
        const rawTestId =
          req.query?.testId ?? (typeof body.testId === "string" ? body.testId : undefined);
        const testId = rawTestId?.trim();
        if (!testId) return fail(400, "Test ID is required.");
        await clearTestProgress(user.userId, testId);
        return ok({ ok: true });
      }
      default:
        return fail(405, "Method not allowed.");
    }
  } catch (err) {
    return toResponse(err);
  }
}
