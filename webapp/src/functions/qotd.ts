import { backendSupabaseConfigured, HttpError } from "../config/supabaseAdmin";
import { requireTeacherOrAdmin } from "./adminDoubts";
import {
  createQotd,
  deleteQotd,
  evaluateQotdAnswer,
  getQotdById,
  getTodayDateString,
  listActiveQotd,
  listAllQotd,
  updateQotd,
  type QotdInput,
} from "../services/qotdService";
import { asObject, authenticate, fail, ok, okPrivateRead, okPublicRead, toResponse, type BackendRequest, type BackendResponse } from "./http";

export async function handleQotd(req: BackendRequest): Promise<BackendResponse> {
  try {
    const method = req.method.toUpperCase();
    const body = asObject(req.body);

    switch (method) {
      case "GET": {
        const isTeacherView = req.query?.teacher === "true" || req.query?.all === "true";
        if (isTeacherView) {
          await requireTeacherOrAdmin(req);
          const date = req.query?.date;
          const subject = req.query?.subject;
          const classLevel = req.query?.class;
          const questions = await listAllQotd({ date, subject, classLevel });
          return okPrivateRead({ questions });
        }

        // Student view: filter by class level and date (defaults to today)
        const classLevel = req.query?.class;
        const date = req.query?.date || getTodayDateString();
        const subject = req.query?.subject;
        const questions = await listActiveQotd({ classLevel, date, subject });
        return okPublicRead({ questions, date });
      }

      case "POST": {
        // Check if this is an answer evaluation request
        if (req.query?.action === "answer" || body.action === "answer" || (body.qotdId && body.studentAnswer !== undefined)) {
          // Only signed-in users may evaluate an answer; otherwise the correct answer
          // is handed out before the student has attempted the question.
          try {
            await authenticate(req);
          } catch (err) {
            if (process.env.NODE_ENV === "production" && backendSupabaseConfigured) throw err;
            // Local/offline demo mode keeps working without a live Supabase session.
          }

          const qotdId = String(body.qotdId || req.query?.id || "");
          const studentAnswer = String(body.studentAnswer || "");
          if (!qotdId) return fail(400, "Missing Question of the Day ID (qotdId).");

          const evaluation = await evaluateQotdAnswer(qotdId, studentAnswer);
          return ok(evaluation);
        }

        // Teacher creating a new Question of the Day
        const user = await requireTeacherOrAdmin(req);
        const questionText = typeof body.question_text === "string" ? body.question_text.trim() : "";
        const correctAnswer = typeof body.correct_answer === "string" ? body.correct_answer.trim() : "";
        const subject = typeof body.subject === "string" ? body.subject.trim() : "";
        const classLevel = typeof body.class_level === "string" ? body.class_level.trim() : "10";
        const scheduledDate = typeof body.scheduled_date === "string" ? body.scheduled_date.trim() : getTodayDateString();
        const scheduledTime = typeof body.scheduled_time === "string" ? body.scheduled_time.trim() : "00:00:00";
        const explanation = typeof body.explanation === "string" ? body.explanation.trim() : null;
        const isActive = body.is_active !== false;

        let options: string[] | null = null;
        if (Array.isArray(body.options)) {
          options = body.options.map(String).filter((s) => s.trim().length > 0);
        }

        if (!questionText) return fail(400, "Question text is required.");
        if (!correctAnswer) return fail(400, "Correct answer / model answer is required.");
        if (!subject) return fail(400, "Subject is required.");

        const input: QotdInput = {
          question_text: questionText,
          correct_answer: correctAnswer,
          explanation,
          subject,
          class_level: classLevel,
          scheduled_date: scheduledDate,
          scheduled_time: scheduledTime,
          options,
          is_active: isActive,
        };

        const question = await createQotd(user.userId, input);
        return ok({ question }, 201);
      }

      case "PATCH": {
        await requireTeacherOrAdmin(req);
        const id = String(body.id || req.query?.id || "");
        if (!id) return fail(400, "Missing question id.");

        const patchInput: Partial<QotdInput> = {};
        if (body.question_text !== undefined) patchInput.question_text = String(body.question_text);
        if (body.correct_answer !== undefined) patchInput.correct_answer = String(body.correct_answer);
        if (body.explanation !== undefined) patchInput.explanation = body.explanation ? String(body.explanation) : null;
        if (body.subject !== undefined) patchInput.subject = String(body.subject);
        if (body.class_level !== undefined) patchInput.class_level = String(body.class_level);
        if (body.scheduled_date !== undefined) patchInput.scheduled_date = String(body.scheduled_date);
        if (body.scheduled_time !== undefined) patchInput.scheduled_time = body.scheduled_time ? String(body.scheduled_time) : null;
        if (body.is_active !== undefined) patchInput.is_active = Boolean(body.is_active);
        if (Array.isArray(body.options)) {
          patchInput.options = body.options.map(String).filter((s) => s.trim().length > 0);
        } else if (body.options === null) {
          patchInput.options = null;
        }

        const question = await updateQotd(id, patchInput);
        return ok({ question });
      }

      case "DELETE": {
        await requireTeacherOrAdmin(req);
        const id = String(req.query?.id || body.id || "");
        if (!id) return fail(400, "Missing question id.");

        await deleteQotd(id);
        return ok({ success: true, deletedId: id });
      }

      default:
        return fail(405, `Method ${method} not allowed`);
    }
  } catch (err) {
    return toResponse(err);
  }
}
