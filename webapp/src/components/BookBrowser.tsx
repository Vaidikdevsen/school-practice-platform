"use client";

import { useState } from "react";
import ClassNote from "@/components/ClassNote";
import { useClassLevel } from "@/lib/useClassLevel";
import type { Book } from "@/lib/books";

const size = (kb: number) => (kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`);

export default function BookBrowser({ books }: { books: Book[] }) {
  const [classLevel] = useClassLevel();
  const [subject, setSubject] = useState("");

  const forClass = books.filter((b) => b.classLevel === classLevel);
  const subjects = [...new Map(forClass.map((b) => [b.subjectSlug, b.subject])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const list = forClass.filter((b) => !subject || b.subjectSlug === subject);

  return (
    <div className="stack">
      <div>
        <h1 style={{ fontSize: "1.8rem" }}>Digital books</h1>
        <p style={{ margin: 0 }}>Read your books on screen. They open as PDF in a new tab.</p>
        <ClassNote classLevel={classLevel} />
      </div>

      {forClass.length > 0 && (
        <label className="field" style={{ maxWidth: 260 }}>
          <span>Subject</span>
          <select className="select" value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option value="">All subjects</option>
            {subjects.map(([slug, name]) => (
              <option key={slug} value={slug}>
                {name}
              </option>
            ))}
          </select>
        </label>
      )}

      {list.length === 0 ? (
        <div className="card">
          <h3>No books for Class {classLevel} yet</h3>
          <p className="muted">
            Books appear here once PDF files are added to <code>webapp/public/books/{classLevel}/&lt;subject&gt;/</code>. Only add books the school is allowed to share.
          </p>
        </div>
      ) : (
        <ul className="book-grid">
          {list.map((b) => (
            <li key={b.id} className="card book-card">
              <div className="book-cover" aria-hidden="true">
                <span>{b.title}</span>
              </div>
              <strong>{b.title}</strong>
              <small className="muted">
                {b.subject} - PDF, {size(b.sizeKb)}
              </small>
              <a className="btn btn-primary small" href={b.url} target="_blank" rel="noopener noreferrer">
                Open book
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
