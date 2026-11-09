import { and, asc, eq, isNull, max } from "drizzle-orm";
import { db, type Conn } from "../../shared/db/index.js";
import { chapters, sections } from "../../shared/db/schema.js";

export type ChapterRow = typeof chapters.$inferSelect;

export const chapterOut = (c: ChapterRow) => ({
  id: c.id,
  title: c.title,
  order: c.order,
  section_id: c.section_id,
});

/** Оглавление: разделы с главами и отдельно главы без раздела. */
export async function outlineOf(bookId: number) {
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

/** Главы в том порядке, в котором их читают: разделы и отдельные главы идут по общему order. */
export async function chaptersInReadingOrder(bookId: number) {
  const outline = await outlineOf(bookId);
  return [
    ...outline.sections.map((s) => ({ order: s.order, chapters: s.chapters })),
    ...outline.chapters.map((c) => ({ order: c.order, chapters: [c] })),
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
    .where(and(eq(chapters.book_id, bookId), isNull(chapters.section_id)));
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
