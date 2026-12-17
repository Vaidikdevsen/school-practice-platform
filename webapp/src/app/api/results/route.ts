import { handleResults } from "@/functions/mocks";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const run = async (req: Request) => toNextResponse(await handleResults(await toBackendRequest(req)), req);

export const GET = run;
export const POST = run;
