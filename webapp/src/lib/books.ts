import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { dirs, titleize } from "./files";

/*
 * Digital books are plain PDF files in frontend/public/books, laid out as:
 *   public/books/<class>/<subject>/<book-title>.pdf        e.g. 10/science/ncert-science-class-10.pdf
 * Cached in server memory with a 3-minute TTL + background revalidation so repeated page visits
 * do not scan the filesystem on every request.
 */
export type Book = {
  id: string;
  classLevel: 10 | 12;
  subject: string;
  subjectSlug: string;
  title: string;
  url: string;
  sizeKb: number;
};

const ROOT = path.join(process.cwd(), "public", "books");
const BOOKS_TTL_MS = 3 * 60 * 1000;

let booksCache: { data: Book[]; freshUntil: number; revalidating: boolean } | null = null;

async function scanBooksFromDisk(): Promise<Book[]> {
  const books: Book[] = [];
  for (const cls of await dirs(ROOT)) {
    if (cls !== "10" && cls !== "12") continue;
    for (const subjectSlug of await dirs(path.join(ROOT, cls))) {
      const folder = path.join(ROOT, cls, subjectSlug);
      for (const file of await fs.readdir(folder)) {
        if (!/\.pdf$/i.test(file)) continue;
        const stat = await fs.stat(path.join(folder, file));
        books.push({
          id: `${cls}/${subjectSlug}/${file}`,
          classLevel: Number(cls) as 10 | 12,
          subject: titleize(subjectSlug),
          subjectSlug,
          title: titleize(file.replace(/\.pdf$/i, "")),
          url: `/books/${cls}/${encodeURIComponent(subjectSlug)}/${encodeURIComponent(file)}`,
          sizeKb: Math.max(1, Math.round(stat.size / 1024)),
        });
      }
    }
  }
  return books.sort((a, b) => a.subject.localeCompare(b.subject) || a.title.localeCompare(b.title));
}

export async function listBooks(): Promise<Book[]> {
  const now = Date.now();
  if (booksCache) {
    if (now > booksCache.freshUntil && !booksCache.revalidating) {
      booksCache.revalidating = true;
      void scanBooksFromDisk()
        .then((fresh) => {
          booksCache = { data: fresh, freshUntil: Date.now() + BOOKS_TTL_MS, revalidating: false };
        })
        .catch(() => {
          if (booksCache) booksCache.revalidating = false;
        });
    }
    return booksCache.data;
  }

  const data = await scanBooksFromDisk();
  booksCache = { data, freshUntil: now + BOOKS_TTL_MS, revalidating: false };
  return data;
}
