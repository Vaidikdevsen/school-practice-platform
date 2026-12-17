import {
  getSupabaseAdmin,
  HttpError,
  backendSupabaseConfigured,
} from "../config/supabaseAdmin";
import { requireAdminAccess } from "./adminUsers";
import {
  RevisionService,
  REVISION_BUCKET_NAME,
  safePdfPath,
  signStreamQuery,
} from "../services/revisionService";
import { listPapers } from "../services/pyqService";
import {
  listMocks,
  deleteMockTest,
} from "../services/mockService";
import { subjectById } from "../data/content";
import { serverCache } from "../lib/serverCache";
import {
  asObject,
  fail,
  ok,
  toResponse,
  type BackendRequest,
  type BackendResponse,
} from "./http";

export const PYQ_BUCKET_NAME = "PYQS";

export type StorageRevisionItem = {
  id: string;
  title: string;
  class_level: 10 | 12;
  classLevel: 10 | 12;
  subject_id: string;
  subjectId: string;
  subject: string;
  subjectName: string;
  chapter_slug: string;
  chapterSlug: string;
  chapter_name: string;
  chapterName: string;
  storage_bucket: string;
  storageBucket: string;
  storage_path: string;
  storagePath: string;
  pdfUrl: string;
  is_published: boolean;
  isPublished: boolean;
  has_broken_link: boolean;
  hasBrokenLink: boolean;
  created_at: string;
  createdAt: string;
};

export type StoragePyqItem = {
  id: string;
  title: string;
  class_level: 10 | 12;
  classLevel: 10 | 12;
  subject_id: string;
  subjectId: string;
  subject: string;
  year: number;
  storage_bucket: string;
  storageBucket: string;
  storage_path: string;
  storagePath: string;
  pdfUrl: string;
  has_broken_link: boolean;
  hasBrokenLink: boolean;
  created_at: string;
  createdAt: string;
};

export type StorageMockItem = {
  id: string;
  title: string;
  class_level: 10 | 12;
  classLevel: 10 | 12;
  subject_id: string;
  subjectId: string;
  subject: string;
  subjectName: string;
  type: "mock" | "revision";
  duration_minutes: number;
  durationMinutes: number;
  question_count: number;
  questionCount: number;
  total_marks: number;
  totalMarks: number;
  is_published: boolean;
  isPublished: boolean;
  created_at: string;
  createdAt: string;
};

export type OrphanedStorageFile = {
  id: string;
  bucket: string;
  path: string;
  name: string;
  size: number;
  class_level: 10 | 12 | null;
  classLevel: 10 | 12 | null;
  updated_at: string;
  updatedAt: string;
  previewUrl: string;
};

export type BrokenDbLink = {
  id: string;
  itemType: "revision" | "pyq";
  title: string;
  classLevel: 10 | 12;
  subject: string;
  bucket: string;
  storagePath: string;
};

// Local fallback PYQs when Supabase is not configured
const fallbackPyqs: StoragePyqItem[] = [
  {
    id: "pyq-math-10-2024",
    title: "CBSE Class 10 Mathematics Standard Set 1 (2024)",
    class_level: 10,
    classLevel: 10,
    subject_id: "maths",
    subjectId: "maths",
    subject: "Mathematics",
    year: 2024,
    storage_bucket: PYQ_BUCKET_NAME,
    storageBucket: PYQ_BUCKET_NAME,
    storage_path: "10/maths/2024-standard-set1.pdf",
    storagePath: "10/maths/2024-standard-set1.pdf",
    pdfUrl: "/papers/10/maths/2024-standard-set1.pdf",
    has_broken_link: false,
    hasBrokenLink: false,
    created_at: new Date(Date.now() - 40 * 86400_000).toISOString(),
    createdAt: new Date(Date.now() - 40 * 86400_000).toISOString(),
  },
  {
    id: "pyq-sci-10-2024",
    title: "CBSE Class 10 Science Board Paper Set 2 (2024)",
    class_level: 10,
    classLevel: 10,
    subject_id: "science",
    subjectId: "science",
    subject: "Science",
    year: 2024,
    storage_bucket: PYQ_BUCKET_NAME,
    storageBucket: PYQ_BUCKET_NAME,
    storage_path: "10/science/2024-science-set2.pdf",
    storagePath: "10/science/2024-science-set2.pdf",
    pdfUrl: "/papers/10/science/2024-science-set2.pdf",
    has_broken_link: false,
    hasBrokenLink: false,
    created_at: new Date(Date.now() - 35 * 86400_000).toISOString(),
    createdAt: new Date(Date.now() - 35 * 86400_000).toISOString(),
  },
  {
    id: "pyq-math-12-2024",
    title: "CBSE Class 12 Mathematics Board Paper Set 1 (2024)",
    class_level: 12,
    classLevel: 12,
    subject_id: "maths",
    subjectId: "maths",
    subject: "Mathematics",
    year: 2024,
    storage_bucket: PYQ_BUCKET_NAME,
    storageBucket: PYQ_BUCKET_NAME,
    storage_path: "12/maths/2024-maths-set1.pdf",
    storagePath: "12/maths/2024-maths-set1.pdf",
    pdfUrl: "/papers/12/maths/2024-maths-set1.pdf",
    has_broken_link: false,
    hasBrokenLink: false,
    created_at: new Date(Date.now() - 30 * 86400_000).toISOString(),
    createdAt: new Date(Date.now() - 30 * 86400_000).toISOString(),
  },
];

const memoryUnpublishedIds = new Set<string>();

/**
 * Recursively lists files in a Supabase Storage bucket up to depth 3.
 */
async function listBucketFilesRecursive(
  bucket: string,
  prefix = "",
  depth = 0
): Promise<
  Array<{
    bucket: string;
    path: string;
    name: string;
    size: number;
    updatedAt: string;
  }>
> {
  if (!backendSupabaseConfigured || depth > 3) return [];
  const db = getSupabaseAdmin();
  try {
    const { data, error } = await db.storage.from(bucket).list(prefix, {
      limit: 200,
      sortBy: { column: "name", order: "asc" },
    });
    if (error || !Array.isArray(data)) return [];

    const results: Array<{
      bucket: string;
      path: string;
      name: string;
      size: number;
      updatedAt: string;
    }> = [];

    for (const item of data) {
      if (!item.name || item.name === ".emptyFolderPlaceholder") continue;
      const fullPath = prefix ? `${prefix}/${item.name}` : item.name;
      const isFolder = item.id === null || (!item.metadata && !item.name.includes("."));
      if (isFolder) {
        const nested = await listBucketFilesRecursive(bucket, fullPath, depth + 1);
        results.push(...nested);
      } else {
        results.push({
          bucket,
          path: fullPath,
          name: item.name,
          size: Number((item.metadata as any)?.size ?? 0),
          updatedAt: String(item.updated_at || item.created_at || new Date().toISOString()),
        });
      }
    }
    return results;
  } catch {
    return [];
  }
}

function inferClassFromPath(p: string): 10 | 12 | null {
  if (/^(?:12\/|.*\/12\/|12-)/i.test(p)) return 12;
  if (/^(?:10\/|.*\/10\/|10-)/i.test(p)) return 10;
  return null;
}

export function resolveSubjectForClass(
  classLevel: 10 | 12,
  rawSubject: string
): { subjectId: string; subjectName: string; subjectSlug: string } {
  const cls: 10 | 12 = Number(classLevel) === 12 ? 12 : 10;
  const cleaned = (rawSubject || "")
    .trim()
    .toLowerCase()
    .replace(/-(?:10|12)$/, "")
    .replace(/[_\s]+/g, "-");

  switch (cleaned) {
    case "mathematics":
    case "maths":
    case "math":
      return {
        subjectId: `maths-${cls}`,
        subjectName: "Mathematics",
        subjectSlug: "maths",
      };
    case "science":
      return {
        subjectId: `science-${cls}`,
        subjectName: "Science",
        subjectSlug: "science",
      };
    case "social-science":
    case "socialscience":
    case "sst":
      return {
        subjectId: `social-science-${cls}`,
        subjectName: "Social Science",
        subjectSlug: "social-science",
      };
    case "english":
      return {
        subjectId: `english-${cls}`,
        subjectName: "English",
        subjectSlug: "english",
      };
    case "hindi":
      return {
        subjectId: `hindi-${cls}`,
        subjectName: "Hindi",
        subjectSlug: "hindi",
      };
    case "artificial-intelligence":
    case "artificialintelligence":
    case "ai":
      return {
        subjectId: `ai-${cls}`,
        subjectName: "Artificial Intelligence",
        subjectSlug: "ai",
      };
    case "physics":
      return {
        subjectId: `physics-${cls}`,
        subjectName: "Physics",
        subjectSlug: "physics",
      };
    case "chemistry":
      return {
        subjectId: `chemistry-${cls}`,
        subjectName: "Chemistry",
        subjectSlug: "chemistry",
      };
    default: {
      const fallbackSlug =
        cleaned.replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "") || "maths";
      const matched = subjectById(`${fallbackSlug}-${cls}`) ?? subjectById(rawSubject.trim());
      if (matched) {
        const slug = matched.id.replace(/-(?:10|12)$/, "");
        return {
          subjectId: matched.id,
          subjectName: matched.name === "Maths" ? "Mathematics" : matched.name,
          subjectSlug: slug,
        };
      }
      return {
        subjectId: `${fallbackSlug}-${cls}`,
        subjectName: rawSubject.trim() || "Mathematics",
        subjectSlug: fallbackSlug,
      };
    }
  }
}

export async function getStorageAuditData(filters?: {
  classLevel?: 10 | 12;
}): Promise<{
  summary: {
    totalPdfs: number;
    totalRevisionSheets: number;
    totalPyqs: number;
    totalMockTests: number;
    publishedMockTests: number;
    orphanedFilesCount: number;
    brokenLinksCount: number;
  };
  revisionSheets: StorageRevisionItem[];
  pyqs: StoragePyqItem[];
  mockTests: StorageMockItem[];
  orphanedFiles: OrphanedStorageFile[];
  brokenLinks: BrokenDbLink[];
}> {
  const cacheKey = `storage:audit:${filters?.classLevel ?? "all"}`;
  return serverCache.getOrFetch(
    cacheKey,
    async () => getStorageAuditDataUncached(filters),
    { ttlMs: 180_000, staleWhileRevalidateMs: 300_000, tags: ["storage", "revision", "pyqs", "mocks"] }
  );
}

async function getStorageAuditDataUncached(filters?: {
  classLevel?: 10 | 12;
}) {
  // 1. Load Revision Sheets (including unpublished sheets for admin storage audit)
  const rawRevisions = await RevisionService.listRevisionSheets({ includeUnpublished: true });

  // 2. Load PYQs
  let rawPyqs: StoragePyqItem[] = [];
  if (backendSupabaseConfigured) {
    try {
      const papers = await listPapers();
      rawPyqs = papers.map((p) => ({
        id: p.id,
        title: p.title,
        class_level: p.classLevel,
        classLevel: p.classLevel,
        subject_id: p.subjectSlug,
        subjectId: p.subjectSlug,
        subject: p.subject,
        year: p.year,
        storage_bucket: PYQ_BUCKET_NAME,
        storageBucket: PYQ_BUCKET_NAME,
        storage_path: p.storagePath,
        storagePath: p.storagePath,
        pdfUrl: `/api/revision/pdf?path=${encodeURIComponent(p.storagePath)}&class=${p.classLevel}&subject=${encodeURIComponent(p.subjectSlug)}`,
        has_broken_link: false,
        hasBrokenLink: false,
        created_at: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      }));
    } catch {
      rawPyqs = [...fallbackPyqs];
    }
  } else {
    rawPyqs = [...fallbackPyqs];
  }

  // 3. Load Mock Tests (both published and unpublished when Supabase is configured)
  let rawMocks: StorageMockItem[] = [];
  if (backendSupabaseConfigured) {
    try {
      const db = getSupabaseAdmin();
      const { data: testRows, error } = await db
        .from("tests")
        .select(
          "id, title, class_level, subject_id, type, duration_minutes, is_published, created_at"
        )
        .order("created_at", { ascending: false });

      if (!error && Array.isArray(testRows) && testRows.length > 0) {
        const testIds = testRows.map((t) => String(t.id));
        const { data: tqRows } = await db
          .from("test_questions")
          .select("test_id, question_id")
          .in("test_id", testIds);

        const qCountByTest = new Map<string, number>();
        for (const r of tqRows ?? []) {
          const tId = String(r.test_id);
          qCountByTest.set(tId, (qCountByTest.get(tId) ?? 0) + 1);
        }

        rawMocks = testRows.map((r) => {
          const id = String(r.id);
          const cls = (Number(r.class_level) === 12 ? 12 : 10) as 10 | 12;
          const subId = String(r.subject_id || "maths-10");
          const subName = subjectById(subId)?.name ?? subId;
          const qCount = qCountByTest.get(id) ?? 0;
          const isPub =
            Boolean(r.is_published) && !memoryUnpublishedIds.has(id);
          const createdAt = String(r.created_at || new Date().toISOString());

          return {
            id,
            title: String(r.title),
            class_level: cls,
            classLevel: cls,
            subject_id: subId,
            subjectId: subId,
            subject: subName,
            subjectName: subName,
            type: r.type === "revision" ? "revision" : "mock",
            duration_minutes: Number(r.duration_minutes ?? 30),
            durationMinutes: Number(r.duration_minutes ?? 30),
            question_count: qCount,
            questionCount: qCount,
            total_marks: qCount * 2,
            totalMarks: qCount * 2,
            is_published: isPub,
            isPublished: isPub,
            created_at: createdAt,
            createdAt,
          };
        });
      }
    } catch {
      // Fallback below
    }
  }

  if (rawMocks.length === 0) {
    const fallbackMocks = await listMocks();
    rawMocks = fallbackMocks.map((m) => {
      const isPub = !memoryUnpublishedIds.has(m.id);
      const qCount = m.questions?.length ?? m.questionIds?.length ?? 0;
      const totalMarks = m.totalMarks ?? qCount;
      const subName = m.subjectName ?? subjectById(m.subjectId)?.name ?? m.subjectId;
      const createdAt = m.createdAt ?? new Date().toISOString();
      return {
        id: m.id,
        title: m.title,
        class_level: m.classLevel,
        classLevel: m.classLevel,
        subject_id: m.subjectId,
        subjectId: m.subjectId,
        subject: subName,
        subjectName: subName,
        type: m.type,
        duration_minutes: m.durationMinutes,
        durationMinutes: m.durationMinutes,
        question_count: qCount,
        questionCount: qCount,
        total_marks: totalMarks,
        totalMarks,
        is_published: isPub,
        isPublished: isPub,
        created_at: createdAt,
        createdAt,
      };
    });
  }

  // 4. List actual storage files in REVISION_SHEETS and PYQS buckets to detect orphans and broken links
  const [revBucketFiles, pyqBucketFiles] = await Promise.all([
    listBucketFilesRecursive(REVISION_BUCKET_NAME),
    listBucketFilesRecursive(PYQ_BUCKET_NAME),
  ]);

  const revBucketPaths = new Set(
    revBucketFiles.map((f) => f.path.replace(/^\/+/, ""))
  );
  const pyqBucketPaths = new Set(
    pyqBucketFiles.map((f) => f.path.replace(/^\/+/, ""))
  );

  const dbReferencedRevPaths = new Set<string>();
  const dbReferencedPyqPaths = new Set<string>();
  const brokenLinks: BrokenDbLink[] = [];

  const revisionSheets: StorageRevisionItem[] = rawRevisions.map((r) => {
    const cleanPath = (r.storagePath || "").replace(/^\/+/, "");
    if (cleanPath) dbReferencedRevPaths.add(cleanPath);
    const hasBrokenLink =
      backendSupabaseConfigured &&
      revBucketFiles.length > 0 &&
      Boolean(cleanPath) &&
      !revBucketPaths.has(cleanPath);

    if (hasBrokenLink) {
      brokenLinks.push({
        id: r.id,
        itemType: "revision",
        title: r.title,
        classLevel: r.classLevel,
        subject: r.subjectName,
        bucket: r.storageBucket || REVISION_BUCKET_NAME,
        storagePath: cleanPath,
      });
    }

    const isPub = (r.isPublished !== false) && !memoryUnpublishedIds.has(r.id);

    return {
      id: r.id,
      title: r.title,
      class_level: r.classLevel,
      classLevel: r.classLevel,
      subject_id: r.subjectId,
      subjectId: r.subjectId,
      subject: r.subjectName,
      subjectName: r.subjectName,
      chapter_slug: r.chapterSlug,
      chapterSlug: r.chapterSlug,
      chapter_name: r.chapterName,
      chapterName: r.chapterName,
      storage_bucket: r.storageBucket || REVISION_BUCKET_NAME,
      storageBucket: r.storageBucket || REVISION_BUCKET_NAME,
      storage_path: cleanPath,
      storagePath: cleanPath,
      pdfUrl: r.pdfUrl,
      is_published: isPub,
      isPublished: isPub,
      has_broken_link: hasBrokenLink,
      hasBrokenLink,
      created_at: r.createdAt,
      createdAt: r.createdAt,
    };
  });

  const pyqs: StoragePyqItem[] = rawPyqs.map((p) => {
    const cleanPath = (p.storagePath || "").replace(/^\/+/, "");
    if (cleanPath) dbReferencedPyqPaths.add(cleanPath);
    const hasBrokenLink =
      backendSupabaseConfigured &&
      pyqBucketFiles.length > 0 &&
      Boolean(cleanPath) &&
      !pyqBucketPaths.has(cleanPath);

    if (hasBrokenLink) {
      brokenLinks.push({
        id: p.id,
        itemType: "pyq",
        title: p.title,
        classLevel: p.classLevel,
        subject: p.subject,
        bucket: PYQ_BUCKET_NAME,
        storagePath: cleanPath,
      });
    }

    return {
      ...p,
      has_broken_link: hasBrokenLink,
      hasBrokenLink,
    };
  });

  const orphanedFiles: OrphanedStorageFile[] = [];
  for (const f of revBucketFiles) {
    const clean = f.path.replace(/^\/+/, "");
    if (!dbReferencedRevPaths.has(clean)) {
      const cls = inferClassFromPath(clean);
      orphanedFiles.push({
        id: `${REVISION_BUCKET_NAME}:${clean}`,
        bucket: REVISION_BUCKET_NAME,
        path: clean,
        name: f.name,
        size: f.size,
        class_level: cls,
        classLevel: cls,
        updated_at: f.updatedAt,
        updatedAt: f.updatedAt,
        previewUrl: `/api/revision/pdf?path=${encodeURIComponent(clean)}&class=${cls ?? 10}`,
      });
    }
  }
  for (const f of pyqBucketFiles) {
    const clean = f.path.replace(/^\/+/, "");
    if (!dbReferencedPyqPaths.has(clean) && !dbReferencedRevPaths.has(clean)) {
      const cls = inferClassFromPath(clean);
      orphanedFiles.push({
        id: `${PYQ_BUCKET_NAME}:${clean}`,
        bucket: PYQ_BUCKET_NAME,
        path: clean,
        name: f.name,
        size: f.size,
        class_level: cls,
        classLevel: cls,
        updated_at: f.updatedAt,
        updatedAt: f.updatedAt,
        previewUrl: `/api/revision/pdf?path=${encodeURIComponent(clean)}&class=${cls ?? 10}`,
      });
    }
  }

  const clsFilter = filters?.classLevel;
  const filteredRevisions =
    clsFilter === 10 || clsFilter === 12
      ? revisionSheets.filter((r) => r.classLevel === clsFilter)
      : revisionSheets;
  const filteredPyqs =
    clsFilter === 10 || clsFilter === 12
      ? pyqs.filter((p) => p.classLevel === clsFilter)
      : pyqs;
  const filteredMocks =
    clsFilter === 10 || clsFilter === 12
      ? rawMocks.filter((m) => m.classLevel === clsFilter)
      : rawMocks;
  const filteredOrphans =
    clsFilter === 10 || clsFilter === 12
      ? orphanedFiles.filter(
          (o) => o.classLevel === null || o.classLevel === clsFilter
        )
      : orphanedFiles;

  const summary = {
    totalPdfs: revisionSheets.length + pyqs.length,
    totalRevisionSheets: revisionSheets.length,
    totalPyqs: pyqs.length,
    totalMockTests: rawMocks.length,
    publishedMockTests: rawMocks.filter((m) => m.isPublished).length,
    orphanedFilesCount: orphanedFiles.length,
    brokenLinksCount: brokenLinks.length,
  };

  return {
    summary,
    revisionSheets: filteredRevisions,
    pyqs: filteredPyqs,
    mockTests: filteredMocks,
    orphanedFiles: filteredOrphans,
    brokenLinks,
  };
}

/**
 * Updates metadata (title, class_level, subject, year) or published status for a storage/content item.
 */
export async function updateStorageContentItem(input: {
  id: string;
  itemType: "revision" | "pyq" | "mock";
  title?: string;
  classLevel?: 10 | 12;
  subject?: string;
  year?: number;
  isPublished?: boolean;
}): Promise<{ ok: true }> {
  const id = (input.id || "").trim();
  if (!id) throw new HttpError(400, "Item ID is required.");

  if (input.isPublished !== undefined) {
    if (input.isPublished) {
      memoryUnpublishedIds.delete(id);
    } else {
      memoryUnpublishedIds.add(id);
    }
  }

  const fallbackClass: 10 | 12 = input.classLevel === 12 ? 12 : 10;

  if (input.itemType === "revision") {
    const localPatch: Parameters<typeof RevisionService.updateLocalRevisionSheet>[1] = {};
    if (input.title !== undefined && input.title.trim()) {
      localPatch.title = input.title.trim();
    }
    if (input.classLevel === 10 || input.classLevel === 12) {
      localPatch.classLevel = input.classLevel;
    }
    if (input.subject !== undefined && input.subject.trim()) {
      const resolved = resolveSubjectForClass(fallbackClass, input.subject);
      localPatch.subjectId = resolved.subjectId;
      localPatch.subjectName = resolved.subjectName;
      localPatch.subjectSlug = resolved.subjectSlug;
    }
    if (input.isPublished !== undefined) {
      localPatch.isPublished = Boolean(input.isPublished);
    }
    RevisionService.updateLocalRevisionSheet(id, localPatch);
  }

  if (!backendSupabaseConfigured) {
    if (input.itemType === "pyq") {
      const target = fallbackPyqs.find((p) => p.id === id);
      if (target) {
        if (input.title) target.title = input.title.trim();
        if (input.classLevel === 10 || input.classLevel === 12) {
          target.classLevel = input.classLevel;
          target.class_level = input.classLevel;
        }
        if (input.subject) {
          const resolved = resolveSubjectForClass(target.classLevel, input.subject);
          target.subject = resolved.subjectName;
          target.subjectId = resolved.subjectSlug;
          target.subject_id = resolved.subjectSlug;
        }
        if (input.year) target.year = input.year;
      }
    }
    return { ok: true };
  }

  const db = getSupabaseAdmin();

  if (input.itemType === "mock") {
    let targetClass: 10 | 12 = fallbackClass;
    if (input.classLevel !== 10 && input.classLevel !== 12 && input.subject !== undefined) {
      const { data: existingTest } = await db
        .from("tests")
        .select("class_level")
        .eq("id", id)
        .maybeSingle();
      if (Number(existingTest?.class_level) === 12) targetClass = 12;
    }

    const patch: Record<string, unknown> = {};
    if (input.title !== undefined && input.title.trim()) {
      patch.title = input.title.trim();
    }
    if (input.classLevel === 10 || input.classLevel === 12) {
      patch.class_level = input.classLevel;
    }
    if (input.subject !== undefined && input.subject.trim()) {
      const resolved = resolveSubjectForClass(targetClass, input.subject);
      patch.subject_id = resolved.subjectId;
      // Ensure the subject exists in public.subjects so foreign key constraint is satisfied
      await db
        .from("subjects")
        .upsert(
          { id: resolved.subjectId, class_level: targetClass, name: resolved.subjectName },
          { onConflict: "id" }
        );
    }
    if (input.isPublished !== undefined) {
      patch.is_published = Boolean(input.isPublished);
    }
    if (Object.keys(patch).length > 0) {
      const { error } = await db.from("tests").update(patch).eq("id", id);
      if (error) throw new HttpError(500, `Failed to update mock test: ${error.message}`);
    }
    return { ok: true };
  }

  if (input.itemType === "revision") {
    let targetClass: 10 | 12 = fallbackClass;
    if (input.classLevel !== 10 && input.classLevel !== 12 && input.subject !== undefined) {
      try {
        const { data: existingRev } = await db
          .from("revision_sheets")
          .select("class_level")
          .eq("id", id)
          .maybeSingle();
        if (Number(existingRev?.class_level) === 12) targetClass = 12;
      } catch {}
    }

    const patch: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (input.title !== undefined && input.title.trim()) {
      patch.title = input.title.trim();
    }
    if (input.classLevel === 10 || input.classLevel === 12) {
      patch.class_level = input.classLevel;
    }
    if (input.subject !== undefined && input.subject.trim()) {
      const resolved = resolveSubjectForClass(targetClass, input.subject);
      patch.subject_id = resolved.subjectId;
      patch.subject_name = resolved.subjectName;
      patch.subject_slug = resolved.subjectSlug;
    }
    if (input.isPublished !== undefined) {
      patch.is_published = Boolean(input.isPublished);
    }
    try {
      const { error } = await db.from("revision_sheets").update(patch).eq("id", id);
      if (error && "is_published" in patch) {
        const { is_published: _omit, ...fallbackPatch } = patch;
        await db.from("revision_sheets").update(fallbackPatch).eq("id", id);
      }
    } catch {
      // Ignore if stored locally or in papers table
    }
    return { ok: true };
  }

  if (input.itemType === "pyq") {
    let targetClass: 10 | 12 = fallbackClass;
    if (input.classLevel !== 10 && input.classLevel !== 12 && input.subject !== undefined) {
      const { data: existingPaper } = await db
        .from("papers")
        .select("class_level")
        .eq("id", id)
        .maybeSingle();
      if (Number(existingPaper?.class_level) === 12) targetClass = 12;
    }

    const patch: Record<string, unknown> = {};
    if (input.title !== undefined && input.title.trim()) {
      patch.title = input.title.trim();
    }
    if (input.classLevel === 10 || input.classLevel === 12) {
      patch.class_level = input.classLevel;
    }
    let resolvedSubject: ReturnType<typeof resolveSubjectForClass> | null = null;
    if (input.subject !== undefined && input.subject.trim()) {
      resolvedSubject = resolveSubjectForClass(targetClass, input.subject);
      patch.subject_id = resolvedSubject.subjectSlug;
    }
    if (input.year !== undefined && Number.isFinite(input.year)) {
      patch.year = Number(input.year);
    }
    if (Object.keys(patch).length > 0) {
      let { error } = await db.from("papers").update(patch).eq("id", id);
      if (error && resolvedSubject) {
        patch.subject_id = resolvedSubject.subjectId;
        const retry = await db.from("papers").update(patch).eq("id", id);
        error = retry.error;
      }
      if (error) throw new HttpError(500, `Failed to update PYQ paper: ${error.message}`);
    }
    return { ok: true };
  }

  return { ok: true };
}

/**
 * Deletes a specific Revision Sheet, PYQ Paper, Mock Test, or Orphaned Storage object,
 * or bulk-purges all orphaned storage files (`action: 'purge_orphans'`).
 */
export async function deleteStorageItemOrPurge(input: {
  action?: string;
  id?: string;
  itemType?: "revision" | "pyq" | "mock" | "orphan";
  bucket?: string;
  storagePath?: string;
}): Promise<{ ok: true; purgedCount?: number; message: string }> {
  if (input.action === "purge_orphans") {
    const audit = await getStorageAuditData();
    if (audit.orphanedFiles.length === 0) {
      return {
        ok: true,
        purgedCount: 0,
        message: "No orphaned storage files to purge.",
      };
    }

    if (backendSupabaseConfigured) {
      const db = getSupabaseAdmin();
      const byBucket = new Map<string, string[]>();
      for (const orphan of audit.orphanedFiles) {
        const list = byBucket.get(orphan.bucket) ?? [];
        list.push(orphan.path);
        byBucket.set(orphan.bucket, list);
      }

      for (const [bucket, paths] of byBucket.entries()) {
        if (paths.length > 0) {
          await db.storage.from(bucket).remove(paths);
        }
      }
    }

    return {
      ok: true,
      purgedCount: audit.orphanedFiles.length,
      message: `Purged ${audit.orphanedFiles.length} orphaned storage file(s).`,
    };
  }

  const itemType = input.itemType ?? "revision";
  const id = (input.id || "").trim();

  if (itemType === "orphan") {
    const bucket = (input.bucket || REVISION_BUCKET_NAME).trim();
    const storagePath = (input.storagePath || id.split(":")[1] || "").trim();
    if (!storagePath) {
      throw new HttpError(400, "Storage path is required to delete an orphaned file.");
    }
    // Only delete a file the audit actually classified as orphaned. The old code trusted
    // a caller-supplied bucket + path, so a stolen admin session could erase any object.
    const audit = await getStorageAuditData();
    const orphan = audit.orphanedFiles.find(
      (f) => f.bucket === bucket && f.path === storagePath
    );
    if (!orphan) {
      throw new HttpError(
        404,
        "That file is not in the orphan list. Refresh the storage audit and try again."
      );
    }
    if (backendSupabaseConfigured) {
      const db = getSupabaseAdmin();
      await db.storage.from(orphan.bucket).remove([orphan.path]);
    }
    return { ok: true, message: "Orphaned storage file deleted." };
  }

  if (!id) throw new HttpError(400, "Item ID is required.");

  if (itemType === "mock") {
    await deleteMockTest(id);
    memoryUnpublishedIds.delete(id);
    return { ok: true, message: "Mock test deleted." };
  }

  if (itemType === "revision") {
    await RevisionService.deleteRevisionSheet(id);
    memoryUnpublishedIds.delete(id);
    return { ok: true, message: "Revision sheet and storage object deleted." };
  }

  if (itemType === "pyq") {
    if (!backendSupabaseConfigured) {
      const idx = fallbackPyqs.findIndex((p) => p.id === id);
      if (idx !== -1) fallbackPyqs.splice(idx, 1);
      return { ok: true, message: "PYQ paper deleted." };
    }
    const db = getSupabaseAdmin();
    const { data: row } = await db
      .from("papers")
      .select("storage_path")
      .eq("id", id)
      .maybeSingle();

    const { error } = await db.from("papers").delete().eq("id", id);
    if (error) throw new HttpError(500, `Failed to delete PYQ row: ${error.message}`);

    if (row?.storage_path) {
      try {
        await db.storage.from(PYQ_BUCKET_NAME).remove([String(row.storage_path)]);
      } catch {}
    }
    return { ok: true, message: "PYQ paper and storage object deleted." };
  }

  throw new HttpError(400, "Invalid itemType for storage deletion.");
}

/**
 * Handler for /api/admin/storage (GET, PATCH, DELETE)
 */
export async function handleAdminStorage(
  req: BackendRequest
): Promise<BackendResponse> {
  try {
    await requireAdminAccess(req);
    const method = req.method.toUpperCase();
    const body = asObject(req.body);

    if (method === "GET") {
      if (req.query?.action === "preview") {
        const bucket = String(req.query?.bucket ?? "").trim();
        const storagePath = safePdfPath(String(req.query?.path ?? ""));
        if (bucket !== REVISION_BUCKET_NAME && bucket !== PYQ_BUCKET_NAME) {
          throw new HttpError(400, "Unsupported storage bucket.");
        }
        if (!storagePath) {
          throw new HttpError(400, "A valid PDF storage path is required.");
        }

        if (!backendSupabaseConfigured) {
          if (bucket !== REVISION_BUCKET_NAME) {
            throw new HttpError(503, "Backend database is not configured.");
          }
          const localPdf = RevisionService.getLocalUploadedPdfBuffer({ storagePath });
          if (!localPdf) {
            throw new HttpError(404, "Could not find a local PDF for this storage path.");
          }
          const { queryString } = signStreamQuery({ path: storagePath });
          return ok({
            signedUrl: `/api/revision/pdf?${queryString}`,
          });
        }

        const { data, error } = await getSupabaseAdmin()
          .storage.from(bucket)
          .createSignedUrl(storagePath, 3600);
        if (error || !data?.signedUrl) {
          throw new HttpError(404, "Could not create a preview link for this PDF.");
        }
        return ok({ signedUrl: data.signedUrl });
      }

      const rawClass =
        req.query?.class_level ?? req.query?.classLevel ?? req.query?.class;
      const classLevel =
        Number(rawClass) === 10 || Number(rawClass) === 12
          ? (Number(rawClass) as 10 | 12)
          : undefined;

      const data = await getStorageAuditData({ classLevel });
      return ok(data);
    }

    if (method === "PATCH" || method === "PUT") {
      const id = String(body.id ?? req.query?.id ?? "").trim();
      if (!id) return fail(400, "Item ID is required.");

      const rawType = String(
        body.itemType ?? body.type ?? req.query?.itemType ?? "revision"
      )
        .trim()
        .toLowerCase();
      const itemType: "revision" | "pyq" | "mock" =
        rawType === "pyq" || rawType === "paper"
          ? "pyq"
          : rawType === "mock" || rawType === "test"
          ? "mock"
          : "revision";

      const title =
        typeof body.title === "string" ? body.title.trim() : undefined;
      const rawClass = body.class_level ?? body.classLevel;
      const classLevel =
        Number(rawClass) === 10 || Number(rawClass) === 12
          ? (Number(rawClass) as 10 | 12)
          : undefined;
      const subject =
        typeof body.subject === "string"
          ? body.subject
          : typeof body.subjectId === "string"
          ? body.subjectId
          : undefined;
      const year =
        body.year !== undefined ? Number(body.year) : undefined;
      const rawPub =
        body.is_published !== undefined
          ? body.is_published
          : body.isPublished;
      const isPublished =
        rawPub !== undefined ? Boolean(rawPub) : undefined;

      serverCache.invalidateByTags("storage", "revision", "pyqs", "mocks");
      await updateStorageContentItem({
        id,
        itemType,
        title,
        classLevel,
        subject,
        year,
        isPublished,
      });

      const audit = await getStorageAuditData();
      return ok({ ok: true, ...audit });
    }

    if (method === "DELETE") {
      const action = String(
        req.query?.action ?? body.action ?? ""
      ).trim();
      const id = String(
        req.query?.id ?? body.id ?? ""
      ).trim();
      const rawType = String(
        req.query?.itemType ??
          req.query?.type ??
          body.itemType ??
          body.type ??
          "revision"
      )
        .trim()
        .toLowerCase();
      const itemType: "revision" | "pyq" | "mock" | "orphan" =
        rawType === "pyq" || rawType === "paper"
          ? "pyq"
          : rawType === "mock" || rawType === "test"
          ? "mock"
          : rawType === "orphan"
          ? "orphan"
          : "revision";

      const bucket = String(
        req.query?.bucket ?? body.bucket ?? ""
      ).trim();
      const storagePath = String(
        req.query?.storagePath ?? body.storagePath ?? body.path ?? ""
      ).trim();

      serverCache.invalidateByTags("storage", "revision", "pyqs", "mocks");
      const res = await deleteStorageItemOrPurge({
        action,
        id,
        itemType,
        bucket,
        storagePath,
      });

      const audit = await getStorageAuditData();
      return ok({ ...res, ...audit });
    }

    return fail(405, "Method not allowed.");
  } catch (err) {
    return toResponse(err);
  }
}
