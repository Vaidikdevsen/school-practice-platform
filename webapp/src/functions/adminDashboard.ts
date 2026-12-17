import { backendSupabaseConfigured, getSupabaseAdmin, HttpError } from "../config/supabaseAdmin";
import { ok, fail, toResponse, type BackendRequest, type BackendResponse } from "./http";
import { requireAdminAccess } from "./adminUsers";

export async function handleAdminDashboard(req: BackendRequest): Promise<BackendResponse> {
  try {
    await requireAdminAccess(req);
    if (req.method.toUpperCase() !== "GET") return fail(405, "Method not allowed.");
    if (!backendSupabaseConfigured) {
      throw new HttpError(503, "Backend database is not configured.");
    }

    const now = new Date();
    const startOfDayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const startOfNextDayUtc = new Date(startOfDayUtc.getTime() + 24 * 60 * 60 * 1000);
    const db = getSupabaseAdmin();

    const [usersResult, queriesResult] = await Promise.all([
      db.from("profiles").select("id", { count: "exact", head: true }),
      db
        .from("tutor_messages")
        .select("id", { count: "exact", head: true })
        .eq("role", "student")
        .gte("created_at", startOfDayUtc.toISOString())
        .lt("created_at", startOfNextDayUtc.toISOString()),
    ]);

    if (usersResult.error) {
      throw new HttpError(500, `Failed to count users: ${usersResult.error.message}`);
    }
    if (queriesResult.error) {
      throw new HttpError(500, `Failed to count AI tutor queries: ${queriesResult.error.message}`);
    }
    if (usersResult.count === null || queriesResult.count === null) {
      throw new HttpError(500, "The database did not return dashboard counts.");
    }

    return ok({
      totalUsers: usersResult.count,
      aiQueriesToday: queriesResult.count,
      dateUtc: startOfDayUtc.toISOString().slice(0, 10),
    });
  } catch (err) {
    return toResponse(err);
  }
}
