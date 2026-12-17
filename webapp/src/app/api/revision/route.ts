import { NextResponse } from "next/server";
import { handleRevisionSheets, requireTeacherOrAdminForRevision } from "@/functions/revision";
import { RevisionService } from "@/services/revisionService";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return toNextResponse(await handleRevisionSheets(await toBackendRequest(req)), req);
}

export async function POST(req: Request) {
  const contentType = req.headers.get("content-type") || "";

  // Support multipart/form-data file uploads directly (after verifying teacher/admin access)
  if (contentType.includes("multipart/form-data")) {
    try {
      const headers: Record<string, string> = {};
      req.headers.forEach((v, k) => {
        headers[k.toLowerCase()] = v;
      });
      const { userId } = await requireTeacherOrAdminForRevision({
        method: req.method,
        headers,
      });

      const formData = await req.formData();
      const file = formData.get("file");
      const title = String(formData.get("title") || "");
      const classLevel = Number(formData.get("classLevel") || 10) === 12 ? 12 : 10;
      const subjectId = String(formData.get("subjectId") || "");
      const subjectName = String(formData.get("subjectName") || "");
      const subjectSlug = String(formData.get("subjectSlug") || "");
      const chapterSlug = String(formData.get("chapterSlug") || "");
      const chapterName = String(formData.get("chapterName") || "");

      let fileBuffer: Buffer | undefined;
      let fileName: string | undefined;

      if (file && typeof (file as Blob).arrayBuffer === "function") {
        const arrayBuf = await (file as Blob).arrayBuffer();
        fileBuffer = Buffer.from(arrayBuf);
        fileName = (file as File).name || "revision-sheet.pdf";
      }

      const sheet = await RevisionService.uploadRevisionSheet({
        title,
        classLevel,
        subjectId,
        subjectName: subjectName || undefined,
        subjectSlug: subjectSlug || undefined,
        chapterSlug,
        chapterName: chapterName || undefined,
        fileName,
        fileBuffer,
        uploadedBy: userId,
      });

      return NextResponse.json({ sheet }, { status: 201, headers: { "Cache-Control": "no-store" } });
    } catch (err: any) {
      const status = typeof err?.status === "number" ? err.status : 500;
      return NextResponse.json(
        { error: err?.message || "Could not upload revision sheet." },
        { status, headers: { "Cache-Control": "no-store" } }
      );
    }
  }

  return toNextResponse(await handleRevisionSheets(await toBackendRequest(req)), req);
}

export async function DELETE(req: Request) {
  return toNextResponse(await handleRevisionSheets(await toBackendRequest(req)), req);
}
