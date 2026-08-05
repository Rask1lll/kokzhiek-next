import { and, asc, eq, inArray, max, sql } from "drizzle-orm";
import { db, type Conn } from "../db/index.js";
import { bookCollaborators, books, chapters, sections, subjects, users } from "../db/schema.js";
import { toPublic } from "../lib/files.js";
import { AppError, notFound } from "../lib/http.js";
import { gradeOut, type Locale } from "../lib/i18n.js";
import type { Book } from "./access.js";
import { getSettings } from "./settings.js";

export const chapterOut = (c: typeof chapters.$inferSelect) => ({
  id: c.id,
  title: c.title,
  order: c.order,
  section_id: c.section_id,
});

export async function booksOut(rows: Book[], locale: Locale) {
  if (!rows.length) return [];
  const [allSubjects, collaborators] = await Promise.all([
    db.select().from(subjects),
    db
      .select({ book_id: bookCollaborators.book_id, id: users.id, name: users.name, email: users.email })
      .from(bookCollaborators)
      .innerJoin(users, eq(users.id, bookCollaborators.user_id))
      .where(inArray(bookCollaborators.book_id, rows.map((b) => b.id))),
  ]);
  return rows.map((b) => ({
    id: b.id,
    title: b.title,
    description: b.description,
    language: b.language,
    status: b.status,
    rejection_reason: b.rejection_reason,
    subject: allSubjects.find((s) => s.id === b.subject_id),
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
    collaborators: collaborators
      .filter((c) => c.book_id === b.id)
      .map((c) => ({ id: c.id, name: c.name, email: c.email })),
  }));
}

export async function bookOut(bookId: number, locale: Locale) {
  const [book] = await db.select().from(books).where(eq(books.id, bookId));
  if (!book) throw notFound();
  return (await booksOut([book], locale))[0]!;
}

export async function sectionsOf(bookId: number) {
  const [sectionRows, chapterRows] = await Promise.all([
    db.select().from(sections).where(eq(sections.book_id, bookId)).orderBy(asc(sections.order), asc(sections.id)),
    db.select().from(chapters).where(eq(chapters.book_id, bookId)).orderBy(asc(chapters.order), asc(chapters.id)),
  ]);
  return {
    sections: sectionRows.map((s) => ({
      id: s.id,
      title: s.title,
      order: s.order,
      chapters: chapterRows.filter((c) => c.section_id === s.id).map(chapterOut),
    })),
    chapters: chapterRows.filter((c) => c.section_id === null).map(chapterOut),
  };
}

export const bookWithContent = async (bookId: number, locale: Locale) => ({
  ...(await bookOut(bookId, locale)),
  ...(await sectionsOf(bookId)),
});

/** Главы в том порядке, в котором их читают: разделы и отдельные главы идут по общему order. */
export async function chaptersInReadingOrder(bookId: number) {
  const content = await sectionsOf(bookId);
  return [
    ...content.sections.map((s) => ({ order: s.order, chapters: s.chapters })),
    ...content.chapters.map((c) => ({ order: c.order, chapters: [c] })),
  ]
    .sort((a, b) => a.order - b.order)
    .flatMap((item) => item.chapters);
}

/** Следующий order верхнего уровня: он общий у разделов и глав без раздела. */
export async function nextTopOrder(conn: Conn, bookId: number) {
  const [s] = await conn.select({ value: max(sections.order) }).from(sections).where(eq(sections.book_id, bookId));
  const [c] = await conn
    .select({ value: max(chapters.order) })
    .from(chapters)
    .where(and(eq(chapters.book_id, bookId), sql`${chapters.section_id} is null`));
  return Math.max(s?.value ?? 0, c?.value ?? 0) + 1;
}

export async function nextChapterOrder(conn: Conn, bookId: number, sectionId: number | null) {
  if (sectionId === null) return nextTopOrder(conn, bookId);
  const [c] = await conn
    .select({ value: max(chapters.order) })
    .from(chapters)
    .where(eq(chapters.section_id, sectionId));
  return (c?.value ?? 0) + 1;
}

export async function checkBooksLimit(userId: number) {
  const { max_books_per_user } = await getSettings();
  const count = await db.$count(books, eq(books.created_by, userId));
  if (count >= max_books_per_user) throw new AppError(422, "books_limit", { max: max_books_per_user });
}

export async function checkChaptersLimit(bookId: number) {
  const { max_chapters_per_book } = await getSettings();
  const count = await db.$count(chapters, eq(chapters.book_id, bookId));
  if (count >= max_chapters_per_book) throw new AppError(422, "chapters_limit", { max: max_chapters_per_book });
}
