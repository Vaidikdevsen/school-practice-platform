import { handleMockProgress } from "@/functions/mocks";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const run = async (req: Request) => toNextResponse(await handleMockProgress(await toBackendRequest(req)), req);

export const GET = run;
export const PUT = run;
export const POST = run;
export const DELETE = run;
