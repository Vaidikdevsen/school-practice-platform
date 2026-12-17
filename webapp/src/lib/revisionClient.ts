import { getAccessToken } from "@/lib/apiAuth";
import { getCached, invalidateClientCache, setCached, swrFetch } from "@/lib/clientCache";
import { chapterName, subjectById, subjects } from "@/data/contentMeta";
import {
  getRevisionSheetMetaBySlug,
  getRevisionSheetMetadata,
  loadRevisionSheetContent,
  type ChapterRevisionSheet,
} from "@/data/revisionSheets";
import { supabase, supabaseConfigured } from "@/lib/supabase";

export const REVISION_BUCKET_NAME = "REVISION_SHEETS";
const CUSTOM_REVISION_STORAGE_KEY = "boardprep.custom_revision_sheets.v1";
const MAX_OFFLINE_FALLBACK_BYTES = 2 * 1024 * 1024; // 2 MB

export type RevisionSheetItem = {
  id: string;
  title: string;
  subject?: string;
  chapter?: string;
  summary?: string;
  classLevel: 10 | 12;
  subjectId: string;
  subjectName: string;
  subjectSlug: string;
  chapterSlug: string;
  chapterName: string;
  storageBucket: string;
  storagePath: string;
  pdfUrl: string;
  isCustom?: boolean;
  createdAt?: string;
  localDataUrl?: string;
};

export type UploadRevisionSheetPayload = {
  title: string;
  classLevel: 10 | 12;
  subjectId: string;
  chapterSlug: string;
  chapterName?: string;
  file: File;
};

export type OpenRevisionPdfOptions = {
  id?: string;
  chapterSlug: string;
  classLevel: 10 | 12;
  subjectSlug: string;
  storagePath?: string;
  pdfUrl?: string;
};

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read the selected PDF file."));
    reader.readAsDataURL(file);
  });
}

export function loadLocalCustomRevisionSheets(): RevisionSheetItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CUSTOM_REVISION_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RevisionSheetItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalCustomRevisionSheets(items: RevisionSheetItem[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CUSTOM_REVISION_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // If localStorage quota is exceeded due to large base64 data URL, save without localDataUrl
    try {
      const slim = items.map(({ localDataUrl: _drop, ...rest }) => rest);
      localStorage.setItem(CUSTOM_REVISION_STORAGE_KEY, JSON.stringify(slim));
    } catch {}
  }
}

/**
 * Returns the initial list of revision sheets (merging teacher-uploaded custom sheets
 * and built-in chapter revision PDFs) using lightweight metadata only.
 */
export function getInitialRevisionSheets(filters?: {
  classLevel?: 10 | 12;
  subjectId?: string;
}): RevisionSheetItem[] {
  const cachedServer =
    getCached<RevisionSheetItem[]>(
      `revision:sheets:${filters?.classLevel ?? "all"}:${filters?.subjectId ?? "all"}:false`
    ) ??
    getCached<RevisionSheetItem[]>("revision:sheets:all:all:false") ??
    [];
  const localCustom = [
    ...loadLocalCustomRevisionSheets(),
    ...cachedServer.filter((s) => s.isCustom),
  ];
  const builtIn: RevisionSheetItem[] = getRevisionSheetMetadata({
    classLevel: filters?.classLevel,
    subjectId: filters?.subjectId,
  }).map((s) => ({
    id: s.id,
    title: s.title,
    subject: s.subject,
    chapter: s.chapter,
    summary: s.summary,
    classLevel: s.classLevel,
    subjectId: s.subjectId,
    subjectName: s.subjectName,
    subjectSlug: s.subjectSlug,
    chapterSlug: s.chapterSlug,
    chapterName: s.chapterName,
    storageBucket: REVISION_BUCKET_NAME,
    storagePath: `${s.classLevel}/${s.subjectSlug}/${s.chapterSlug}.pdf`,
    pdfUrl: s.pdfUrl,
    isCustom: false,
  }));

  const byKey = new Map<string, RevisionSheetItem>();
  // Teacher-uploaded sheets take precedence when uploaded for the same class + chapter
  for (const item of [...localCustom, ...builtIn]) {
    if (filters?.classLevel && item.classLevel !== filters.classLevel) continue;
    if (filters?.subjectId && item.subjectId !== filters.subjectId) continue;
    const key = `${item.classLevel}:${item.subjectSlug}:${item.chapterSlug}:${item.isCustom ? item.id : "builtin"}`;
    if (!byKey.has(key)) {
      byKey.set(key, item);
    }
  }

  return Array.from(byKey.values());
}

/**
 * Fetches teacher-uploaded revision sheets from `/api/revision` (and Supabase storage)
 * and merges them with local/built-in revision sheet metadata.
 */
export async function fetchRevisionSheets(
  filters?: {
    classLevel?: 10 | 12;
    subjectId?: string;
    onlyCustom?: boolean;
  },
  onUpdate?: (sheets: RevisionSheetItem[]) => void
): Promise<RevisionSheetItem[]> {
  const cacheKey = `revision:sheets:${filters?.classLevel ?? "all"}:${filters?.subjectId ?? "all"}:${Boolean(filters?.onlyCustom)}`;
  return swrFetch<RevisionSheetItem[]>(
    cacheKey,
    async () => fetchRevisionSheetsUncached(filters),
    {
      ttlMs: 180 * 1000,
      staleTtlMs: 30 * 60 * 1000,
      onUpdate,
    }
  );
}

async function fetchRevisionSheetsUncached(filters?: {
  classLevel?: 10 | 12;
  subjectId?: string;
  onlyCustom?: boolean;
}): Promise<RevisionSheetItem[]> {
  const localCustom = loadLocalCustomRevisionSheets();
  let serverSheets: RevisionSheetItem[] = [];

  try {
    const params = new URLSearchParams();
    if (filters?.classLevel) params.set("classLevel", String(filters.classLevel));
    if (filters?.subjectId) params.set("subjectId", filters.subjectId);
    const qs = params.toString();
    const res = await fetch(qs ? `/api/revision?${qs}` : "/api/revision");
    if (res.ok) {
      const json = (await res.json().catch(() => ({}))) as { sheets?: RevisionSheetItem[] };
      if (Array.isArray(json.sheets)) {
        serverSheets = json.sheets;
      }
    }
  } catch {
    // Offline fallback uses localCustom
  }

  const customMap = new Map<string, RevisionSheetItem>();
  for (const s of [...serverSheets, ...localCustom]) {
    if (filters?.classLevel && s.classLevel !== filters.classLevel) continue;
    if (filters?.subjectId && s.subjectId !== filters.subjectId) continue;
    const existing = localCustom.find((l) => l.id === s.id || l.storagePath === s.storagePath);
    customMap.set(s.storagePath || s.id, {
      ...s,
      subject: s.subject ?? s.subjectName,
      chapter: s.chapter ?? s.chapterName,
      isCustom: true,
      localDataUrl: s.localDataUrl ?? existing?.localDataUrl,
    });
  }

  const mergedCustom = Array.from(customMap.values());
  if (filters?.onlyCustom) {
    return mergedCustom;
  }

  // Merge custom teacher uploads with built-in chapter PDFs without replacing existing sheets
  const customStoragePaths = new Set(mergedCustom.map((c) => c.storagePath));
  const customIds = new Set(mergedCustom.map((c) => c.id));

  const builtIn: RevisionSheetItem[] = getRevisionSheetMetadata({
    classLevel: filters?.classLevel,
    subjectId: filters?.subjectId,
  })
    .filter((s) => {
      const path = `${s.classLevel}/${s.subjectSlug}/${s.chapterSlug}.pdf`;
      return !customStoragePaths.has(path) && !customIds.has(s.id);
    })
    .map((s) => ({
      id: s.id,
      title: s.title,
      subject: s.subject,
      chapter: s.chapter,
      summary: s.summary,
      classLevel: s.classLevel,
      subjectId: s.subjectId,
      subjectName: s.subjectName,
      subjectSlug: s.subjectSlug,
      chapterSlug: s.chapterSlug,
      chapterName: s.chapterName,
      storageBucket: REVISION_BUCKET_NAME,
      storagePath: `${s.classLevel}/${s.subjectSlug}/${s.chapterSlug}.pdf`,
      pdfUrl: s.pdfUrl,
      isCustom: false,
    }));

  return [...mergedCustom, ...builtIn];
}

/**
 * Loads full revision sheet details on demand (signed PDF URL via `/api/revision/view` +
 * dynamically imported sheet content when viewing a specific sheet).
 */
export async function loadRevisionSheetOnDemand(options: OpenRevisionPdfOptions): Promise<{
  signedUrl: string;
  title: string;
  summary?: string;
  sheet?: ChapterRevisionSheet;
}> {
  const meta = getRevisionSheetMetaBySlug(options.chapterSlug, options.classLevel);
  const [signedUrl, sheet] = await Promise.all([
    getRevisionPdfSignedUrl(options),
    options.chapterSlug
      ? loadRevisionSheetContent(options.chapterSlug, options.classLevel).catch(() => undefined)
      : Promise.resolve(undefined),
  ]);
  const fallbackTitle = (options.chapterSlug || "Revision")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return {
    signedUrl,
    title:
      sheet?.chapterName
        ? `Class ${options.classLevel} ${sheet.chapterName} Revision Sheet`
        : meta?.title
        ? `Class ${options.classLevel} ${meta.title}`
        : `Class ${options.classLevel} ${fallbackTitle} Revision Sheet`,
    summary: sheet?.subtitle ?? meta?.summary,
    sheet,
  };
}

/**
 * Uploads a revision sheet PDF to the `REVISION_SHEETS` Supabase storage bucket
 * via `POST /api/revision` using `multipart/form-data` (single upload, no Base64 JSON bloat).
 */
export async function uploadRevisionSheet(
  payload: UploadRevisionSheetPayload
): Promise<RevisionSheetItem> {
  const { file, title, classLevel, subjectId, chapterSlug } = payload;

  if (!file) {
    throw new Error("Please choose a PDF file to upload.");
  }
  const isPdf =
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) {
    throw new Error("Only PDF files (.pdf) can be uploaded as revision sheets.");
  }

  const trimmedTitle = title.trim();
  if (trimmedTitle.length < 2) {
    throw new Error("Please enter a title for the revision sheet.");
  }

  const matchedSub =
    subjectById(subjectId) ??
    subjects.find((s) => s.classLevel === classLevel && s.id === subjectId) ??
    subjects.find((s) => s.classLevel === classLevel);

  const resolvedSubjectId = matchedSub?.id ?? (classLevel === 12 ? "maths-12" : "maths-10");
  const resolvedSubjectName = matchedSub?.name ?? (classLevel === 12 ? "Mathematics" : "Maths");
  const resolvedSubjectSlug = slugify(
    resolvedSubjectName === "Maths" ? "maths" : resolvedSubjectName
  );
  const safeChapterSlug = slugify(chapterSlug || trimmedTitle) || "revision-sheet";
  const resolvedChapterName =
    payload.chapterName?.trim() ||
    (chapterName(safeChapterSlug) !== safeChapterSlug
      ? chapterName(safeChapterSlug)
      : trimmedTitle);

  const uniqueSuffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const storagePath = `${classLevel}/${resolvedSubjectSlug}/${safeChapterSlug}-${uniqueSuffix}.pdf`;

  const token = await getAccessToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("title", trimmedTitle);
  formData.append("classLevel", String(classLevel));
  formData.append("subjectId", resolvedSubjectId);
  formData.append("subjectName", resolvedSubjectName);
  formData.append("subjectSlug", resolvedSubjectSlug);
  formData.append("chapterSlug", safeChapterSlug);
  formData.append("chapterName", resolvedChapterName);

  let serverSheet: RevisionSheetItem | undefined;
  let apiError: string | undefined;

  try {
    const res = await fetch("/api/revision", {
      method: "POST",
      headers,
      body: formData,
    });

    const json = (await res.json().catch(() => ({}))) as {
      sheet?: RevisionSheetItem;
      error?: string;
    };
    if (!res.ok) {
      if (res.status === 400 || res.status === 401 || res.status === 403 || res.status === 413) {
        apiError = json.error || "Could not upload revision sheet.";
      }
    } else if (json.sheet) {
      serverSheet = json.sheet;
    }
  } catch {
    // Offline fallback saves locally below
  }

  if (apiError) {
    throw new Error(apiError);
  }

  if (serverSheet) {
    const created: RevisionSheetItem = {
      ...serverSheet,
      subject: serverSheet.subject ?? serverSheet.subjectName,
      chapter: serverSheet.chapter ?? serverSheet.chapterName,
      isCustom: true,
    };
    // Never persist multi-megabyte localDataUrl blobs into localStorage when server upload succeeds
    const existing = loadLocalCustomRevisionSheets()
      .filter((s) => s.id !== created.id && s.storagePath !== created.storagePath)
      .map(({ localDataUrl: _drop, ...rest }) => rest);
    saveLocalCustomRevisionSheets([created, ...existing]);
    invalidateClientCache("revision:");
    return created;
  }

  // Offline fallback: only read fileToDataUrl when network fails and file is <= 2 MB
  const offlineDataUrl =
    file.size <= MAX_OFFLINE_FALLBACK_BYTES
      ? await fileToDataUrl(file).catch(() => undefined)
      : undefined;

  const createdOffline: RevisionSheetItem = {
    id:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `rev-${Date.now()}`,
    title: trimmedTitle,
    subject: resolvedSubjectName,
    chapter: resolvedChapterName,
    classLevel,
    subjectId: resolvedSubjectId,
    subjectName: resolvedSubjectName,
    subjectSlug: resolvedSubjectSlug,
    chapterSlug: safeChapterSlug,
    chapterName: resolvedChapterName,
    storageBucket: REVISION_BUCKET_NAME,
    storagePath,
    pdfUrl: `/api/revision/pdf?chapter=${encodeURIComponent(
      safeChapterSlug
    )}&class=${classLevel}&subject=${encodeURIComponent(
      resolvedSubjectSlug
    )}&path=${encodeURIComponent(storagePath)}`,
    isCustom: true,
    createdAt: new Date().toISOString(),
    ...(offlineDataUrl ? { localDataUrl: offlineDataUrl } : {}),
  };

  const existing = loadLocalCustomRevisionSheets().filter(
    (s) => s.id !== createdOffline.id && s.storagePath !== createdOffline.storagePath
  );
  saveLocalCustomRevisionSheets([createdOffline, ...existing]);
  invalidateClientCache("revision:");

  return createdOffline;
}

/**
 * Deletes a teacher-uploaded revision sheet.
 */
export async function deleteRevisionSheet(id: string): Promise<void> {
  const local = loadLocalCustomRevisionSheets();
  const target = local.find((s) => s.id === id);
  saveLocalCustomRevisionSheets(local.filter((s) => s.id !== id));
  invalidateClientCache("revision:");

  if (typeof window !== "undefined" && supabaseConfigured && target?.storagePath) {
    try {
      await supabase().storage.from(REVISION_BUCKET_NAME).remove([target.storagePath]);
    } catch {}
  }

  const token = await getAccessToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    await fetch(`/api/revision?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers,
    });
  } catch {}
}

/**
 * Resolves a viewable/printable PDF URL for a revision sheet.
 * Requests a signed URL from Supabase Storage bucket REVISION_SHEETS
 * (via /api/revision/view or client-side Supabase), falling back to local uploaded or static PDF.
 */
export async function getRevisionPdfSignedUrl(options: OpenRevisionPdfOptions): Promise<string> {
  const pdfCacheKey = `revision:pdf:${options.id ?? ""}:${options.classLevel}:${options.subjectSlug}:${options.chapterSlug}:${options.storagePath ?? ""}`;
  return swrFetch<string>(
    pdfCacheKey,
    async () => getRevisionPdfSignedUrlUncached(options),
    { ttlMs: 10 * 60 * 1000, staleTtlMs: 5 * 60 * 1000 }
  );
}

async function getRevisionPdfSignedUrlUncached(options: OpenRevisionPdfOptions): Promise<string> {
  const { id, chapterSlug, classLevel, subjectSlug, storagePath, pdfUrl } = options;

  // Check if there is a locally cached custom PDF in browser storage
  const localCustom = loadLocalCustomRevisionSheets().find(
    (s) =>
      (id && s.id === id) ||
      (storagePath && s.storagePath === storagePath) ||
      (chapterSlug && s.chapterSlug === chapterSlug && s.classLevel === classLevel)
  );

  const localFallback =
    localCustom?.localDataUrl ||
    (pdfUrl && !pdfUrl.startsWith("/api/revision/pdf") ? pdfUrl : undefined) ||
    `/revision/cheat-sheets/${classLevel}/${subjectSlug}/${chapterSlug}.pdf`;

  // 1. Request signed URL from backend API (which uses service-role key on REVISION_SHEETS bucket)
  try {
    const token = (await getAccessToken()) ?? "";

    const res = await fetch("/api/revision/view", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        id: id || localCustom?.id,
        chapterSlug,
        classLevel,
        subjectSlug,
        storagePath: storagePath || localCustom?.storagePath,
        pdfUrl,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data?.source === "supabase-signed" || data?.source === "direct") {
        return data.signedUrl || data.url;
      }
      if (data?.signedUrl && data.signedUrl.includes("stream=1")) {
        return data.signedUrl;
      }
      if (localCustom?.localDataUrl) {
        return localCustom.localDataUrl;
      }
      if (data?.signedUrl && !data.signedUrl.includes("/object/public/revision/")) {
        return data.signedUrl;
      }
      if (data?.url && !data.url.includes("/object/public/revision/")) {
        return data.url;
      }
    }
  } catch {
    // Backend API fetch failed; proceed to client-side Supabase checks
  }

  // 2. Client-side Supabase check with REVISION_SHEETS bucket first
  if (typeof window !== "undefined" && supabaseConfigured) {
    try {
      const client = supabase();
      const runtimeEnv = (window as unknown as { __BOARDPREP_ENV__?: Record<string, string> }).__BOARDPREP_ENV__;
      const candidateBuckets = [
        REVISION_BUCKET_NAME,
        process.env.NEXT_PUBLIC_REVISION_STORAGE_BUCKET,
        runtimeEnv?.NEXT_PUBLIC_REVISION_STORAGE_BUCKET,
        process.env.NEXT_PUBLIC_REVISION_BUCKET,
        runtimeEnv?.NEXT_PUBLIC_REVISION_BUCKET,
        "revision_sheets",
        "revision",
        "cheat-sheets",
      ].filter(Boolean) as string[];

      const normSubject = (subjectSlug || "general").toLowerCase();
      const capitalizedSubject = normSubject.charAt(0).toUpperCase() + normSubject.slice(1);

      const candidatePaths = [
        storagePath?.replace(/^\/+/, ""),
        localCustom?.storagePath?.replace(/^\/+/, ""),
        pdfUrl && !pdfUrl.startsWith("/api/")
          ? pdfUrl.replace(/^\/+/, "").replace(/^revision\//i, "")
          : undefined,
        `${classLevel}/${normSubject}/${chapterSlug}.pdf`,
        `${classLevel}/${capitalizedSubject}/${chapterSlug}.pdf`,
        `cheat-sheets/${classLevel}/${normSubject}/${chapterSlug}.pdf`,
        `cheat-sheets/${classLevel}/${capitalizedSubject}/${chapterSlug}.pdf`,
        `${normSubject}/${chapterSlug}.pdf`,
        `${chapterSlug}.pdf`,
      ].filter(Boolean) as string[];

      for (const bucket of candidateBuckets) {
        for (const cleanPath of candidatePaths) {
          try {
            const { data: signed, error: signErr } = await client.storage
              .from(bucket)
              .createSignedUrl(cleanPath, 3600);
            if (!signErr && signed?.signedUrl) {
              setCached(
                `revision:pdf:${id ?? ""}:${classLevel}:${subjectSlug}:${chapterSlug}:${storagePath ?? ""}`,
                signed.signedUrl,
                { ttlMs: 10 * 60 * 1000, staleTtlMs: 5 * 60 * 1000 }
              );
              return signed.signedUrl;
            }
          } catch {}
        }
      }
    } catch {}
  }

  // 3. Fallback to local uploaded data URL or static PDF
  return localFallback;
}
