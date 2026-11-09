import { and, eq } from "drizzle-orm";
import type { User } from "../../shared/current-user.js";
import { db } from "../../shared/db/index.js";
import { chapters, sections } from "../../shared/db/schema.js";
import { AppError, fieldError, notFound } from "../../shared/errors.js";
import { changeBook } from "../changes/index.js";
import { getSettings } from "../settings/index.js";
import type { ChapterInput, ChapterPatch } from "./outline.schemas.js";
import { chapterOut, nextChapterOrder, type ChapterRow } from "./outline.service.js";

async function checkSection(bookId: number, sectionId: number | null | undefined) {
  if (!sectionId) return;
  const [section] = await db
    .select()
    .from(sections)
    .where(and(eq(sections.id, sectionId), eq(sections.book_id, bookId)));
  if (!section) throw fieldError("section_id", "v_invalid");
}

async function checkChaptersLimit(bookId: number) {
  const { max_chapters_per_book: limit } = await getSettings();
  const count = await db.$count(chapters, eq(chapters.book_id, bookId));
  if (count >= limit) throw new AppError(422, "chapters_limit", { max: limit });
}

export async function createChapter(user: User, bookId: number, input: ChapterInput) {
  await checkSection(bookId, input.section_id);
  await checkChaptersLimit(bookId);
  const section_id = input.section_id ?? null;
  const chapter = await changeBook(
    user,
    bookId,
    (c: ChapterRow) => ({ type: "chapter_created", entity: `chapter:${c.id}`, label: c.title }),
    async (tx) => {
      const order = await nextChapterOrder(tx, bookId, section_id);
      const [created] = await tx
        .insert(chapters)
        .values({ book_id: bookId, title: input.title, section_id, order })
        .returning();
      return created!;
    },
  );
  return chapterOut(chapter);
}

export async function updateChapter(user: User, chapter: ChapterRow, input: ChapterPatch) {
  const { title = chapter.title, section_id } = input;
  await checkSection(chapter.book_id, section_id);
  const updated = await changeBook(
    user,
    chapter.book_id,
    { type: "chapter_updated", entity: `chapter:${chapter.id}`, label: title, merge: true },
    async (tx) => {
      const moved = section_id !== undefined && section_id !== chapter.section_id;
      const place = moved && { section_id, order: await nextChapterOrder(tx, chapter.book_id, section_id) };
      const [row] = await tx
        .update(chapters)
        .set({ title, ...place })
        .where(eq(chapters.id, chapter.id))
        .returning();
      if (!row) throw notFound();
      return row;
    },
  );
  return chapterOut(updated);
}

export async function deleteChapter(user: User, chapter: ChapterRow) {
  await changeBook(
    user,
    chapter.book_id,
    { type: "chapter_deleted", entity: `chapter:${chapter.id}`, label: chapter.title },
    (tx) => tx.delete(chapters).where(eq(chapters.id, chapter.id)),
  );
}
