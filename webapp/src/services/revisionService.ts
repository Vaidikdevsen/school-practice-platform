import { SUBJECTS_BY_CLASS } from "../lib/subjects";
import { createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getSupabaseAdmin, backendSupabaseConfigured, HttpError } from "../config/supabaseAdmin";
import { serverCache } from "../lib/serverCache";
import { chapterName as sampleChapterName, subjectById as sampleSubjectById, subjects as sampleSubjects } from "../data/content";

export const REVISION_BUCKET_NAME = "REVISION_SHEETS";

export type RevisionSheetRecord = {
  id: string;
  title: string;
  classLevel: 10 | 12;
  subjectId: string;
  subjectName: string;
  subjectSlug: string;
  chapterSlug: string;
  chapterName: string;
  storageBucket: string;
  storagePath: string;
  pdfUrl: string;
  isPublished?: boolean;
  isCustom?: boolean;
  createdAt: string;
};

export type CreateRevisionSheetInput = {
  title: string;
  classLevel: 10 | 12;
  subjectId: string;
  subjectName?: string;
  subjectSlug?: string;
  chapterSlug: string;
  chapterName?: string;
  fileName?: string;
  fileBase64?: string;
  fileBuffer?: Buffer;
  contentType?: string;
  storagePath?: string;
  uploadedBy?: string;
};

export type RevisionPdfRequest = {
  id?: string;
  chapterSlug?: string;
  classLevel?: number;
  subjectSlug?: string;
  storagePath?: string;
  pdfUrl?: string;
  userJwtToken?: string;
  includeUnpublished?: boolean;
};

export type RevisionPdfResult = {
  title: string;
  signedUrl: string;
  url: string;
  bucket?: string;
  storagePath?: string;
  source: "supabase-signed" | "supabase-public" | "local-static" | "direct";
};

const SUBJECT_ALIASES: Record<string, string[]> = {
  ...Object.fromEntries(
    [...SUBJECTS_BY_CLASS[10], ...SUBJECTS_BY_CLASS[12]].map((s) => [
      s.slug,
      [s.slug, s.name, s.name.replace(/ /g, "_"), s.name.replace(/ /g, "-")],
    ])
  ),
  maths: ["maths", "Maths", "mathematics", "Mathematics"],
  mathematics: ["mathematics", "Mathematics", "maths", "Maths"],
  science: ["science", "Science"],
  "social-science": ["social-science", "Social Science", "social_science", "Social-Science", "SocialScience"],
  english: ["english", "English"],
  physics: ["physics", "Physics"],
  chemistry: ["chemistry", "Chemistry"],
  hindi: ["hindi", "Hindi"],
  ai: ["ai", "AI", "Artificial Intelligence", "Artificial_Intelligence"],
};

const CUSTOM_REVISION_STORE_PATH = path.join(process.cwd(), ".data", "custom-revision-sheets.json");
const CUSTOM_PDF_DIR = path.join(process.cwd(), ".data", "revision-pdfs");
let memoryRevisionStore: RevisionSheetRecord[] | null = null;

/**
 * Accepts only a relative PDF path that is safe to join to a base folder or use as a
 * storage key. Rejects absolute paths, Windows drive paths, `..` traversal segments,
 * empty segments and anything that is not a PDF. Returns the cleaned relative path.
 */
export function safePdfPath(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null;
  const clean = raw.trim().replace(/\\/g, "/").replace(/^\/+/, "");
  if (!clean || clean.includes("\0") || !/\.pdf$/i.test(clean)) return null;
  if (/^[a-zA-Z]:/.test(clean)) return null;
  const parts = clean.split("/");
  if (parts.some((part) => part === "" || part === "." || part === "..")) return null;
  return parts.join("/");
}

/**
 * Strips anything outside /^[a-zA-Z0-9_-]+$/ and rejects `/` and `..` so chapterSlug
 * and subjectSlug cannot be used to inject multi-segment paths.
 */
export function safeSlug(raw: string | null | undefined): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed || trimmed.includes("/") || trimmed.includes("\\") || trimmed.includes("..")) {
    return "";
  }
  const cleaned = trimmed.replace(/[^a-zA-Z0-9_-]/g, "");
  return /^[a-zA-Z0-9_-]+$/.test(cleaned) ? cleaned : "";
}

const STREAM_FALLBACK_SECRET = randomBytes(32).toString("hex");
const STREAM_TTL_MS = 60 * 60 * 1000;

function getStreamSecret(): string {
  return (
    (process.env.ADMIN_SESSION_SECRET ?? "").trim() ||
    (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim() ||
    (process.env.ADMIN_ACCESS_KEY ?? "").trim() ||
    STREAM_FALLBACK_SECRET
  );
}

function buildStreamPayload(params: {
  id?: string;
  chapter?: string;
  class?: string | number;
  subject?: string;
  path?: string;
  exp: number | string;
}): string {
  return [
    "stream=1",
    `id=${String(params.id ?? "").trim()}`,
    `chapter=${String(params.chapter ?? "").trim()}`,
    `class=${String(params.class ?? "").trim()}`,
    `subject=${String(params.subject ?? "").trim()}`,
    `path=${String(params.path ?? "").trim()}`,
    `exp=${String(params.exp).trim()}`,
  ].join("&");
}

export function signStreamQuery(
  params: {
    id?: string;
    chapter?: string;
    class?: string | number;
    subject?: string;
    path?: string;
  },
  now = Date.now()
): { exp: number; sig: string; queryString: string } {
  const exp = now + STREAM_TTL_MS;
  const payload = buildStreamPayload({ ...params, exp });
  const sig = createHmac("sha256", getStreamSecret()).update(payload).digest("hex");
  const search = new URLSearchParams();
  search.set("stream", "1");
  if (params.chapter !== undefined && String(params.chapter) !== "") search.set("chapter", String(params.chapter));
  if (params.class !== undefined && String(params.class) !== "") search.set("class", String(params.class));
  if (params.subject !== undefined && String(params.subject) !== "") search.set("subject", String(params.subject));
  if (params.id) search.set("id", String(params.id));
  if (params.path) search.set("path", String(params.path));
  search.set("exp", String(exp));
  search.set("sig", sig);
  return { exp, sig, queryString: search.toString() };
}

export function verifyStreamQuery(
  query: Record<string, string | undefined> | URLSearchParams | undefined | null,
  now = Date.now()
): boolean {
  if (!query) return false;
  const get = (k: string): string => {
    if (query instanceof URLSearchParams) return query.get(k) ?? "";
    return typeof query[k] === "string" ? query[k]! : "";
  };
  if (get("stream") !== "1") return false;
  const expText = get("exp");
  const givenSig = get("sig");
  const exp = Number(expText);
  if (!Number.isFinite(exp) || exp < now || !givenSig) return false;
  const payload = buildStreamPayload({
    id: get("id"),
    chapter: get("chapter"),
    class: get("class"),
    subject: get("subject"),
    path: get("path"),
    exp,
  });
  const expectedSig = createHmac("sha256", getStreamSecret()).update(payload).digest("hex");
  const want = Buffer.from(expectedSig, "hex");
  const have = Buffer.from(givenSig, "hex");
  return want.length === have.length && timingSafeEqual(want, have);
}

/**
 * Only same-origin absolute paths are safe to hand back to the browser. This blocks
 * protocol-relative (`//evil.com`) and absolute (`https://evil.com`) open redirects.
 */
function safeBrowserUrl(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (value.includes("\\") || /[\u0000-\u001f]/.test(value)) return null;
  return value;
}

function loadLocalRevisionStore(): RevisionSheetRecord[] {
  if (memoryRevisionStore) return memoryRevisionStore;
  try {
    if (fs.existsSync(CUSTOM_REVISION_STORE_PATH)) {
      const raw = fs.readFileSync(CUSTOM_REVISION_STORE_PATH, "utf8");
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        memoryRevisionStore = parsed;
        return memoryRevisionStore;
      }
    }
  } catch {
    // ignore read errors
  }
  memoryRevisionStore = [];
  return memoryRevisionStore;
}

function saveLocalRevisionStore(items: RevisionSheetRecord[]) {
  memoryRevisionStore = items;
  try {
    if (items.length === 0) {
      if (fs.existsSync(CUSTOM_REVISION_STORE_PATH)) {
        fs.unlinkSync(CUSTOM_REVISION_STORE_PATH);
      }
      return;
    }
    fs.mkdirSync(path.dirname(CUSTOM_REVISION_STORE_PATH), { recursive: true });
    fs.writeFileSync(CUSTOM_REVISION_STORE_PATH, JSON.stringify(items, null, 2), "utf8");
  } catch (err) {
    console.warn("[revisionService] Failed to update local revision store:", err);
  }
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function resolveSubjectMeta(classLevel: 10 | 12, subjectIdOrName: string) {
  const classSubjects = sampleSubjects.filter((s) => s.classLevel === classLevel);
  const matched =
    sampleSubjectById(subjectIdOrName) ??
    classSubjects.find(
      (s) =>
        s.id.toLowerCase() === subjectIdOrName.toLowerCase() ||
        s.name.toLowerCase() === subjectIdOrName.toLowerCase()
    ) ??
    classSubjects[0];

  const subjectId = matched?.id ?? (classLevel === 12 ? "maths-12" : "maths-10");
  const subjectName = matched?.name ?? (classLevel === 12 ? "Mathematics" : "Maths");
  const subjectSlug = slugify(subjectName === "Maths" ? "maths" : subjectName);
  return { subjectId, subjectName, subjectSlug, matched };
}

function getCandidateBuckets(): string[] {
  const buckets: string[] = [REVISION_BUCKET_NAME];

  const envBuckets = [
    process.env.REVISION_STORAGE_BUCKET,
    process.env.REVISION_BUCKET,
    process.env.NEXT_PUBLIC_REVISION_STORAGE_BUCKET,
    process.env.NEXT_PUBLIC_REVISION_BUCKET,
    process.env.SUPABASE_REVISION_BUCKET,
  ];

  for (const b of envBuckets) {
    if (b && typeof b === "string" && b.trim()) {
      buckets.push(b.trim());
    }
  }

  const defaults = [
    REVISION_BUCKET_NAME,
    "revision_sheets",
    "revision",
    "cheat-sheets",
  ];
  for (const d of defaults) {
    buckets.push(d);
  }

  return Array.from(new Set(buckets));
}

function getCandidatePaths(
  chapterSlug: string,
  classLevel: number,
  subjectSlug: string,
  pdfUrl?: string,
  storagePath?: string
): string[] {
  const paths: string[] = [];

  if (storagePath) {
    paths.push(storagePath.replace(/^\/+/, ""));
  }

  if (pdfUrl && !pdfUrl.startsWith("data:")) {
    const clean = pdfUrl.replace(/^\/+/, "");
    paths.push(clean);
    const noRev = clean.replace(/^revision\//i, "");
    paths.push(noRev);
    const noCheat = noRev.replace(/^cheat-sheets\//i, "");
    paths.push(noCheat);
    const basename = clean.split("/").pop();
    if (basename) paths.push(basename);
  }

  const cleanChapter = safeSlug(chapterSlug);
  const cleanSubject = safeSlug(subjectSlug) || "general";
  const normSubject = cleanSubject.toLowerCase();
  const subjectList = SUBJECT_ALIASES[normSubject] || [normSubject];

  if (cleanChapter) {
    for (const sub of subjectList) {
      paths.push(`${classLevel}/${sub}/${cleanChapter}.pdf`);
      paths.push(`cheat-sheets/${classLevel}/${sub}/${cleanChapter}.pdf`);
      paths.push(`revision/cheat-sheets/${classLevel}/${sub}/${cleanChapter}.pdf`);
      paths.push(`revision/${classLevel}/${sub}/${cleanChapter}.pdf`);
      paths.push(`${sub}/${cleanChapter}.pdf`);
    }

    paths.push(`${cleanChapter}.pdf`);
    paths.push(`${classLevel}-${normSubject}-${cleanChapter}.pdf`);
    paths.push(`${classLevel}/${cleanChapter}.pdf`);
  }

  return Array.from(new Set(paths.map((p) => p.replace(/^\/+/, ""))))
    .map((p) => safePdfPath(p))
    .filter((p): p is string => Boolean(p));
}

async function ensureRevisionBucketExists(db: ReturnType<typeof getSupabaseAdmin>) {
  try {
    const { data: existing } = await db.storage.getBucket(REVISION_BUCKET_NAME);
    if (!existing) {
      await db.storage.createBucket(REVISION_BUCKET_NAME, {
        public: false,
        fileSizeLimit: 52428800,
        allowedMimeTypes: ["application/pdf"],
      });
    }
  } catch {
    // Ignore if bucket already exists or cannot be inspected
  }
}

export class RevisionService {
  /**
   * Lists teacher-uploaded revision sheets from Supabase (public.revision_sheets or REVISION_SHEETS bucket)
   * merged with local custom revision sheets.
   */
  static async listRevisionSheets(filters?: {
    classLevel?: 10 | 12;
    subjectId?: string;
    subjectSlug?: string;
    chapterSlug?: string;
    includeUnpublished?: boolean;
  }): Promise<RevisionSheetRecord[]> {
    // Load the entire revision sheets list once into Server RAM and filter in Node.js CPU
    const allSheets = await serverCache.getOrFetch<RevisionSheetRecord[]>(
      "revision:dataset:all",
      async () => RevisionService.listRevisionSheetsUncached(),
      { ttlMs: 180_000, staleWhileRevalidateMs: 600_000, tags: ["revision", "storage"] }
    );

    return allSheets.filter((item) => {
      if (!filters?.includeUnpublished && item.isPublished === false) return false;
      if (filters?.classLevel && item.classLevel !== filters.classLevel) return false;
      if (filters?.subjectId && item.subjectId !== filters.subjectId) return false;
      if (filters?.subjectSlug && item.subjectSlug.toLowerCase() !== filters.subjectSlug.toLowerCase()) return false;
      if (filters?.chapterSlug && item.chapterSlug !== filters.chapterSlug) return false;
      return true;
    });
  }

  private static async listRevisionSheetsUncached(filters?: {
    classLevel?: 10 | 12;
    subjectId?: string;
    subjectSlug?: string;
    chapterSlug?: string;
  }): Promise<RevisionSheetRecord[]> {
    const localItems = loadLocalRevisionStore();
    const dbItems: RevisionSheetRecord[] = [];
    const persistedMetadataIds = new Set<string>();

    if (backendSupabaseConfigured) {
      const db = getSupabaseAdmin();

      // 1. Query public.revision_sheets table if available
      try {
        const buildQuery = (cols: string) => {
          let q = db
            .from("revision_sheets")
            .select(cols)
            .order("created_at", { ascending: false });
          if (filters?.classLevel) q = q.eq("class_level", filters.classLevel);
          if (filters?.subjectId) q = q.eq("subject_id", filters.subjectId);
          if (filters?.chapterSlug) q = q.eq("chapter_slug", filters.chapterSlug);
          return q;
        };

        let { data: rows, error } = await buildQuery(
          "id, title, class_level, subject_id, subject_name, subject_slug, chapter_slug, chapter_name, storage_bucket, storage_path, is_published, created_at"
        );
        if (error) {
          const fallbackRes = await buildQuery(
            "id, title, class_level, subject_id, subject_name, subject_slug, chapter_slug, chapter_name, storage_bucket, storage_path, created_at"
          );
          rows = fallbackRes.data;
          error = fallbackRes.error;
        }
        if (!error && Array.isArray(rows)) {
          for (const r of rows as any[]) {
            const id = String(r.id);
            const cls = (Number(r.class_level) === 12 ? 12 : 10) as 10 | 12;
            const cSlug = String(r.chapter_slug || "");
            const sSlug = String(r.subject_slug || "general");
            const sPath = String(r.storage_path || "");
            const isPub = r.is_published === undefined ? true : Boolean(r.is_published);
            persistedMetadataIds.add(id);
            dbItems.push({
              id,
              title: String(r.title),
              classLevel: cls,
              subjectId: String(r.subject_id),
              subjectName: String(r.subject_name),
              subjectSlug: sSlug,
              chapterSlug: cSlug,
              chapterName: String(r.chapter_name || sampleChapterName(cSlug)),
              storageBucket: String(r.storage_bucket || REVISION_BUCKET_NAME),
              storagePath: sPath,
              pdfUrl: `/api/revision/pdf?id=${encodeURIComponent(String(r.id))}&chapter=${encodeURIComponent(
                cSlug
              )}&class=${cls}&subject=${encodeURIComponent(sSlug)}&path=${encodeURIComponent(sPath)}`,
              isPublished: isPub,
              isCustom: true,
              createdAt: String(r.created_at || new Date().toISOString()),
            });
          }
        }
      } catch {
        // Table might not be migrated yet; fall through to storage listing & local items
      }

      // Include older revision metadata even when the newer revision_sheets table
      // already has rows. Both tables can contain active files during migrations.
      try {
        let pQuery = db
          .from("papers")
          .select("id, title, class_level, subject_id, storage_path, source_label, created_at")
          .eq("source_label", "revision-sheet")
          .order("created_at", { ascending: false });

        if (filters?.classLevel) {
          pQuery = pQuery.eq("class_level", filters.classLevel);
        }

        const { data: pRows } = await pQuery;
        if (Array.isArray(pRows)) {
          for (const r of pRows) {
            const cls = (Number(r.class_level) === 12 ? 12 : 10) as 10 | 12;
            const { subjectId, subjectName, subjectSlug } = resolveSubjectMeta(
              cls,
              String(r.subject_id || "")
            );
            const sPath = String(r.storage_path || "");
            const fileBase = sPath.split("/").pop()?.replace(/\.pdf$/i, "") || "sheet";
            const cSlug = fileBase.replace(/^\d+-/, "");
            dbItems.push({
              id: String(r.id),
              title: String(r.title),
              classLevel: cls,
              subjectId,
              subjectName,
              subjectSlug,
              chapterSlug: cSlug,
              chapterName:
                sampleChapterName(cSlug) !== cSlug ? sampleChapterName(cSlug) : String(r.title),
              storageBucket: REVISION_BUCKET_NAME,
              storagePath: sPath,
              pdfUrl: `/api/revision/pdf?id=${encodeURIComponent(String(r.id))}&chapter=${encodeURIComponent(
                cSlug
              )}&class=${cls}&subject=${encodeURIComponent(subjectSlug)}&path=${encodeURIComponent(sPath)}`,
              isCustom: true,
              createdAt: String(r.created_at || new Date().toISOString()),
            });
          }
        }
      } catch {
        // The legacy metadata table may not exist on older installations.
      }
    }

    if (persistedMetadataIds.size > 0) {
      saveLocalRevisionStore(localItems.filter((item) => !persistedMetadataIds.has(item.id)));
    }

    const seenIds = new Set<string>();
    const seenPaths = new Set<string>();
    const merged: RevisionSheetRecord[] = [];

    for (const item of [...dbItems, ...localItems]) {
      if (seenIds.has(item.id) || (item.storagePath && seenPaths.has(item.storagePath))) {
        continue;
      }
      if (filters?.classLevel && item.classLevel !== filters.classLevel) continue;
      if (filters?.subjectId && item.subjectId !== filters.subjectId) continue;
      if (filters?.subjectSlug && item.subjectSlug.toLowerCase() !== filters.subjectSlug.toLowerCase()) continue;
      if (filters?.chapterSlug && item.chapterSlug !== filters.chapterSlug) continue;

      seenIds.add(item.id);
      if (item.storagePath) seenPaths.add(item.storagePath);
      merged.push(item);
    }

    return merged;
  }

  /**
   * Uploads a PDF revision sheet to the Supabase Storage bucket `REVISION_SHEETS`
   * and records its metadata so students can view the PDF.
   */
  static async uploadRevisionSheet(input: CreateRevisionSheetInput): Promise<RevisionSheetRecord> {
    const classNum = Number(input.classLevel);
    if (classNum !== 10 && classNum !== 12) {
      throw new HttpError(400, "Class level must be 10 or 12.");
    }
    const classLevel = classNum as 10 | 12;

    const title = (input.title || "").trim();
    if (title.length < 2) {
      throw new HttpError(400, "Please enter a title for the revision sheet.");
    }
    if (title.length > 160) {
      throw new HttpError(400, "Keep the revision sheet title under 160 characters.");
    }

    const { subjectId, subjectName, subjectSlug, matched } = resolveSubjectMeta(
      classLevel,
      input.subjectId || input.subjectName || ""
    );

    const rawChapterSlug = (input.chapterSlug || "").trim();
    const matchedChapter =
      matched?.chapters.find((c) => c.id === rawChapterSlug) ??
      matched?.chapters.find((c) => c.name.toLowerCase() === (input.chapterName || "").toLowerCase());

    const chapterSlug = matchedChapter?.id || slugify(rawChapterSlug || input.chapterName || title) || "general";
    const chapterName =
      matchedChapter?.name ||
      (input.chapterName && input.chapterName.trim()) ||
      (sampleChapterName(chapterSlug) !== chapterSlug ? sampleChapterName(chapterSlug) : title);

    // Resolve PDF bytes from buffer or base64
    let pdfBuffer: Buffer | null = input.fileBuffer ?? null;
    if (!pdfBuffer && input.fileBase64) {
      const cleanedBase64 = input.fileBase64.replace(/^data:application\/pdf;base64,/i, "").trim();
      if (cleanedBase64) {
        pdfBuffer = Buffer.from(cleanedBase64, "base64");
      }
    }

    if (!pdfBuffer && !input.storagePath) {
      throw new HttpError(400, "Please attach a PDF file for the revision sheet.");
    }

    if (pdfBuffer) {
      if (pdfBuffer.byteLength === 0) {
        throw new HttpError(400, "The uploaded PDF file is empty.");
      }
      if (pdfBuffer.byteLength > 50 * 1024 * 1024) {
        throw new HttpError(400, "PDF file size must be under 50 MB.");
      }
      // Verify PDF magic header (%PDF) when buffer has bytes
      const header = pdfBuffer.subarray(0, 5).toString("utf8");
      if (!header.startsWith("%PDF")) {
        throw new HttpError(400, "Only valid PDF files (.pdf) are allowed for revision sheets.");
      }
    }

    const sheetId = randomUUID();
    const createdAt = new Date().toISOString();
    const safeChapterSlug = slugify(chapterSlug) || "revision-sheet";
    const uniqueSuffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const generatedPath = `${classLevel}/${subjectSlug}/${safeChapterSlug}-${uniqueSuffix}.pdf`;
    let storagePath: string;
    if (input.storagePath !== undefined && input.storagePath.trim() !== "") {
      const safeRequestedPath = safePdfPath(input.storagePath);
      if (!safeRequestedPath) {
        throw new HttpError(400, "Invalid storage path for the revision sheet.");
      }
      storagePath = safeRequestedPath;
    } else {
      storagePath = safePdfPath(generatedPath) ?? `pdf/${uniqueSuffix}.pdf`;
    }

    if (backendSupabaseConfigured) {
      const db = getSupabaseAdmin();
      await ensureRevisionBucketExists(db);

      if (pdfBuffer) {
        const { error: uploadErr } = await db.storage
          .from(REVISION_BUCKET_NAME)
          .upload(storagePath, pdfBuffer, {
            contentType: "application/pdf",
            upsert: true,
          });

        if (uploadErr) {
          throw new HttpError(
            500,
            `Failed to upload PDF to Supabase bucket ${REVISION_BUCKET_NAME}: ${uploadErr.message}`
          );
        }
      }

      // Persist metadata in public.revision_sheets
      try {
        const { error: dbErr } = await db.from("revision_sheets").upsert(
          {
            id: sheetId,
            title,
            class_level: classLevel,
            subject_id: subjectId,
            subject_name: subjectName,
            subject_slug: subjectSlug,
            chapter_slug: chapterSlug,
            chapter_name: chapterName,
            storage_bucket: REVISION_BUCKET_NAME,
            storage_path: storagePath,
            uploaded_by:
              input.uploadedBy &&
              /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
                input.uploadedBy
              )
                ? input.uploadedBy
                : null,
            created_at: createdAt,
            updated_at: createdAt,
          },
          { onConflict: "storage_path" }
        );

        if (dbErr) {
          // Fallback: also store in public.papers with source_label = 'revision-sheet' if revision_sheets table isn't created yet
          const { error: fallbackErr } = await db
            .from("papers")
            .upsert(
              {
                id: sheetId,
                title,
                class_level: classLevel,
                subject_id: subjectSlug,
                year: new Date().getFullYear(),
                storage_path: storagePath,
                source_label: "revision-sheet",
                created_at: createdAt,
              },
              { onConflict: "storage_path" }
            );
          if (fallbackErr) {
            console.warn("[revisionService] Failed to persist revision sheet metadata:", fallbackErr);
          }
        }
      } catch (err) {
        console.warn("[revisionService] Failed to persist revision sheet metadata:", err);
      }
    } else if (pdfBuffer) {
      // Offline/unconfigured mode only: save local PDF copy
      try {
        const baseDir = path.resolve(CUSTOM_PDF_DIR);
        const localPdfPath = path.resolve(baseDir, storagePath);
        if (!localPdfPath.startsWith(baseDir + path.sep)) {
          throw new HttpError(400, "Invalid storage path for the revision sheet.");
        }
        fs.mkdirSync(path.dirname(localPdfPath), { recursive: true });
        fs.writeFileSync(localPdfPath, pdfBuffer);
      } catch (err) {
        if (err instanceof HttpError) throw err;
        // ignore local fs errors
      }
    }

    const record: RevisionSheetRecord = {
      id: sheetId,
      title,
      classLevel,
      subjectId,
      subjectName,
      subjectSlug,
      chapterSlug,
      chapterName,
      storageBucket: REVISION_BUCKET_NAME,
      storagePath,
      pdfUrl: `/api/revision/pdf?id=${encodeURIComponent(sheetId)}&chapter=${encodeURIComponent(
        chapterSlug
      )}&class=${classLevel}&subject=${encodeURIComponent(subjectSlug)}&path=${encodeURIComponent(storagePath)}`,
      isPublished: true,
      isCustom: true,
      createdAt,
    };

    if (!backendSupabaseConfigured) {
      const existing = loadLocalRevisionStore().filter(
        (i) => i.id !== record.id && i.storagePath !== record.storagePath
      );
      saveLocalRevisionStore([record, ...existing]);
    }
    serverCache.invalidateByTags("revision", "storage");

    return record;
  }

  /**
   * Updates a revision sheet's metadata or publish state in the local store.
   */
  static updateLocalRevisionSheet(
    id: string,
    patch: Partial<Pick<RevisionSheetRecord, "title" | "classLevel" | "subjectId" | "subjectName" | "subjectSlug" | "isPublished">>
  ) {
    const items = loadLocalRevisionStore();
    const idx = items.findIndex((i) => i.id === id);
    if (idx !== -1) {
      items[idx] = { ...items[idx], ...patch };
      saveLocalRevisionStore(items);
    }
  }

  /**
   * Deletes a teacher-uploaded revision sheet from metadata and REVISION_SHEETS bucket.
   */
  static async deleteRevisionSheet(id: string): Promise<{ ok: true }> {
    const trimmed = (id || "").trim();
    if (!trimmed) throw new HttpError(400, "Revision sheet ID is required.");

    const localItems = loadLocalRevisionStore();
    const target = localItems.find((i) => i.id === trimmed);
    if (target) {
      saveLocalRevisionStore(localItems.filter((i) => i.id !== trimmed));
      try {
        const safeTargetPath = safePdfPath(target.storagePath);
        if (safeTargetPath) {
          const baseDir = path.resolve(CUSTOM_PDF_DIR);
          const localFilePath = path.resolve(baseDir, safeTargetPath);
          if (localFilePath.startsWith(baseDir + path.sep) && fs.existsSync(localFilePath)) {
            fs.unlinkSync(localFilePath);
          }
        }
      } catch {}
    }

    if (backendSupabaseConfigured) {
      const db = getSupabaseAdmin();
      let storagePathToRemove = target?.storagePath;

      try {
        const { data: row } = await db
          .from("revision_sheets")
          .select("storage_path, storage_bucket")
          .eq("id", trimmed)
          .maybeSingle();
        if (row?.storage_path) {
          storagePathToRemove = String(row.storage_path);
        }
        await db.from("revision_sheets").delete().eq("id", trimmed);
      } catch {}

      try {
        const { data: pRow } = await db
          .from("papers")
          .select("storage_path")
          .eq("id", trimmed)
          .eq("source_label", "revision-sheet")
          .maybeSingle();
        if (pRow?.storage_path) {
          storagePathToRemove = String(pRow.storage_path);
        }
        await db.from("papers").delete().eq("id", trimmed).eq("source_label", "revision-sheet");
      } catch {}

      if (storagePathToRemove) {
        const safeRemovePath = safePdfPath(storagePathToRemove);
        if (safeRemovePath) {
          try {
            await db.storage.from(REVISION_BUCKET_NAME).remove([safeRemovePath]);
          } catch {}
        }
      }
    }

    serverCache.invalidateByTags("revision", "storage");
    return { ok: true };
  }

  /**
   * Returns a locally uploaded PDF Buffer if available (when running offline/without Supabase).
   */
  static getLocalUploadedPdfBuffer(input: RevisionPdfRequest): { buffer: Buffer; title: string } | null {
    const localItems = loadLocalRevisionStore();
    const matched = localItems.find(
      (i) =>
        (input.id && i.id === input.id) ||
        (input.storagePath && i.storagePath === input.storagePath) ||
        (input.chapterSlug &&
          i.chapterSlug === input.chapterSlug &&
          (!input.classLevel || i.classLevel === Number(input.classLevel)))
    );

    const candidatePaths = getCandidatePaths(
      input.chapterSlug || matched?.chapterSlug || "",
      Number(input.classLevel || matched?.classLevel || 10),
      input.subjectSlug || matched?.subjectSlug || "general",
      input.pdfUrl,
      input.storagePath || matched?.storagePath
    );

    for (const rel of candidatePaths) {
      const safeRel = safePdfPath(rel);
      if (!safeRel) continue;
      const baseDir = path.resolve(CUSTOM_PDF_DIR);
      const fullPath = path.resolve(baseDir, safeRel);
      // Defence in depth: never read outside the local PDF folder, even if a path slips through.
      if (!fullPath.startsWith(baseDir + path.sep)) continue;
      try {
        if (fs.existsSync(fullPath)) {
          return {
            buffer: fs.readFileSync(fullPath),
            title: matched?.title || input.chapterSlug || "Revision Sheet",
          };
        }
      } catch {}
    }

    return null;
  }

  /**
   * Resolves a downloadable / viewable PDF URL for a revision cheat sheet.
   * Checks Supabase Storage bucket REVISION_SHEETS first, creating a signed URL
   * with service-role key, and falls back to local static files.
   */
  static async getSignedRevisionPdfUrl(input: RevisionPdfRequest): Promise<RevisionPdfResult> {
    const cacheKey = `revision:signed:${input.id ?? ""}:${input.classLevel ?? 10}:${input.subjectSlug ?? ""}:${input.chapterSlug ?? ""}:${input.storagePath ?? ""}:${input.pdfUrl ?? ""}`;
    return serverCache.getOrFetch<RevisionPdfResult>(
      cacheKey,
      async () => RevisionService.getSignedRevisionPdfUrlUncached(input),
      { ttlMs: 10 * 60_000, staleWhileRevalidateMs: 10 * 60_000, tags: ["revision", "storage"] }
    );
  }

  private static async getSignedRevisionPdfUrlUncached(input: RevisionPdfRequest): Promise<RevisionPdfResult> {
    const sheetId = (input.id ?? "").trim();
    const chapterSlug = (input.chapterSlug ?? "").trim();
    const classLevel = (Number(input.classLevel ?? 10) === 12 ? 12 : 10) as 10 | 12;
    const subjectSlug = (input.subjectSlug ?? "general").trim();
    const storagePathInput = safePdfPath(input.storagePath ?? "") ?? "";
    const pdfUrl = (input.pdfUrl ?? "").trim();
    const safePdfUrl = safeBrowserUrl(pdfUrl);

    const localMatch = loadLocalRevisionStore().find(
      (i) =>
        (sheetId && i.id === sheetId) ||
        (storagePathInput && i.storagePath === storagePathInput) ||
        (chapterSlug && i.chapterSlug === chapterSlug && i.classLevel === classLevel)
    );

    const title =
      localMatch?.title ||
      (chapterSlug
        ? chapterSlug.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
        : "Revision Sheet");

    const localPdfUrl =
      localMatch?.pdfUrl && !localMatch.pdfUrl.startsWith("/api/")
        ? safeBrowserUrl(localMatch.pdfUrl)
        : null;

    const fallbackUrl =
      (safePdfUrl && !safePdfUrl.startsWith("/api/revision/pdf") ? safePdfUrl : null) ??
      localPdfUrl ??
      `/revision/cheat-sheets/${classLevel}/${subjectSlug || "general"}/${chapterSlug || "sheet"}.pdf`;

    if (backendSupabaseConfigured) {
      try {
        const db = getSupabaseAdmin();

        // Never sign a path supplied by the browser. Callers used to send an arbitrary
        // Supabase Storage URL here and receive a 1-hour signed link for any PDF in an
        // allow-listed bucket. Bucket + path are now resolved below from the database
        // (public.revision_sheets) or from server-side candidate paths only.

        const candidatePaths = getCandidatePaths(
          chapterSlug || localMatch?.chapterSlug || "",
          classLevel,
          subjectSlug || localMatch?.subjectSlug || "",
          localPdfUrl ?? undefined,
          localMatch?.storagePath
        );

        // Check public.revision_sheets first (only published sheets unless includeUnpublished is true)
        try {
          let rQuery = db.from("revision_sheets").select("title, storage_bucket, storage_path");
          if (!input.includeUnpublished) {
            rQuery = rQuery.eq("is_published", true);
          }
          if (sheetId) {
            rQuery = rQuery.eq("id", sheetId);
          } else if (storagePathInput) {
            rQuery = rQuery.eq("storage_path", storagePathInput);
          } else if (chapterSlug) {
            rQuery = rQuery.eq("class_level", classLevel).eq("chapter_slug", safeSlug(chapterSlug));
          }
          const { data: revRow } = await rQuery.limit(1).maybeSingle();
          const cleanRowPath = safePdfPath(revRow?.storage_path ? String(revRow.storage_path) : "");
          if (cleanRowPath) {
            candidatePaths.unshift(cleanRowPath);
            const targetBucket = String(revRow?.storage_bucket || REVISION_BUCKET_NAME).trim();
            if (getCandidateBuckets().includes(targetBucket)) {
              const { data: signed, error: signErr } = await db.storage
                .from(targetBucket)
                .createSignedUrl(cleanRowPath, 3600);
              if (!signErr && signed?.signedUrl) {
                return {
                  title: String(revRow?.title || title),
                  signedUrl: signed.signedUrl,
                  url: signed.signedUrl,
                  bucket: targetBucket,
                  storagePath: cleanRowPath,
                  source: "supabase-signed",
                };
              }
            }
          }
        } catch {}

        const candidateBuckets = getCandidateBuckets();

        // Search through candidate buckets (starting with REVISION_SHEETS) and paths
        for (const bucket of candidateBuckets) {
          for (const rawPath of candidatePaths) {
            const cleanPath = safePdfPath(rawPath);
            if (!cleanPath) continue;
            try {
              const { data: signed, error: signErr } = await db.storage.from(bucket).createSignedUrl(cleanPath, 3600);
              if (!signErr && signed?.signedUrl) {
                return {
                  title,
                  signedUrl: signed.signedUrl,
                  url: signed.signedUrl,
                  bucket,
                  storagePath: cleanPath,
                  source: "supabase-signed",
                };
              }
            } catch {}
          }
        }
      } catch (err) {
        console.warn("[revisionService] Failed resolving Supabase storage signed URL:", err);
      }
    }

    // Check if there is a locally uploaded PDF in .data/revision-pdfs
    const localUploaded = RevisionService.getLocalUploadedPdfBuffer(input);
    if (localUploaded) {
      const { queryString } = signStreamQuery({
        id: sheetId || undefined,
        chapter: safeSlug(chapterSlug || localMatch?.chapterSlug || ""),
        class: classLevel,
        subject: safeSlug(subjectSlug || localMatch?.subjectSlug || ""),
        path: storagePathInput || undefined,
      });
      const streamUrl = `/api/revision/pdf?${queryString}`;
      return {
        title: localUploaded.title,
        signedUrl: streamUrl,
        url: streamUrl,
        bucket: REVISION_BUCKET_NAME,
        storagePath: storagePathInput || localMatch?.storagePath,
        source: "local-static",
      };
    }

    // Fallback to local static revision cheat sheet
    return {
      title,
      signedUrl: fallbackUrl,
      url: fallbackUrl,
      source: "local-static",
    };
  }
}