import BookBrowser from "@/components/BookBrowser";
import { listBooks } from "@/lib/books";

// Read the books folder on every request so a newly added PDF shows up without a rebuild.
export const dynamic = "force-dynamic";

export default async function BooksPage() {
  const books = await listBooks();
  return <BookBrowser books={books} />;
}
