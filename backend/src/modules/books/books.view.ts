import { eq } from "drizzle-orm";
import { db } from "../../shared/db/index.js";
import { books } from "../../shared/db/schema.js";
import { notFound } from "../../shared/errors.js";
import { gradeOut, type Locale } from "../../shared/i18n.js";
import { toPublic } from "../../shared/storage.js";
import type { Book } from "../access/index.js";
import { listSubjects } from "../catalog/index.js";
import { collaboratorsOf } from "../collaborators/index.js";
import { outlineOf } from "../outline/index.js";

export async function booksOut(rows: Book[], locale: Locale) {
  if (!rows.length) return [];
  const [subjects, collaborators] = await Promise.all([listSubjects(), collaboratorsOf(rows.map((b) => b.id))]);
  return rows.map((b) => ({
    id: b.id,
    title: b.title,
    description: b.description,
    language: b.language,
    status: b.status,
    rejection_reason: b.rejection_reason,
    subject: subjects.find((s) => s.id === b.subject_id),
    grade: gradeOut(b.grade_id, locale),
    cover_image_url: toPublic(b.cover_image_url),
    settings: b.settings,
    publication: {
      is_published: b.status === "published",
      publisher_id: null,
      year: b.year,
      edition: b.edition,
      isbn: b.isbn,
    },
    created_at: b.created_at,
    updated_at: b.updated_at,
    created_by: b.created_by,
    updated_by: b.updated_by,
    collaborators: collaborators.get(b.id) ?? [],
  }));
}

/** Карточка книги. */
export async function bookOut(bookId: number, locale: Locale) {
  const [book] = await db.select().from(books).where(eq(books.id, bookId));
  if (!book) throw notFound();
  return (await booksOut([book], locale))[0]!;
}

/** Книга вместе с оглавлением. */
export const bookWithContent = async (bookId: number, locale: Locale) => ({
  ...(await bookOut(bookId, locale)),
  ...(await outlineOf(bookId)),
});
