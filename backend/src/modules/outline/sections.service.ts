import { asc, eq } from "drizzle-orm";
import type { User } from "../../shared/current-user.js";
import { chapters, sections } from "../../shared/db/schema.js";
import { changeBook } from "../changes/index.js";
import { nextTopOrder, outlineOf } from "./outline.service.js";

type SectionRow = typeof sections.$inferSelect;

export async function createSection(user: User, bookId: number, title: string) {
  const section = await changeBook(
    user,
    bookId,
    (s: SectionRow) => ({ type: "section_created", entity: `section:${s.id}`, label: s.title }),
    async (tx) => {
      const order = await nextTopOrder(tx, bookId);
      const [created] = await tx.insert(sections).values({ book_id: bookId, title, order }).returning();
      return created!;
    },
  );
  return { id: section.id, title: section.title, order: section.order, chapters: [] };
}

export async function renameSection(user: User, section: SectionRow, title: string) {
  await changeBook(
    user,
    section.book_id,
    { type: "section_updated", entity: `section:${section.id}`, label: title, merge: true },
    (tx) => tx.update(sections).set({ title }).where(eq(sections.id, section.id)),
  );
  return (await outlineOf(section.book_id)).sections.find((s) => s.id === section.id);
}

export async function deleteSection(user: User, section: SectionRow) {
  await changeBook(
    user,
    section.book_id,
    { type: "section_deleted", entity: `section:${section.id}`, label: section.title },
    async (tx) => {
      // Главы остаются в книге без раздела и встают в конец в прежнем порядке
      const rows = await tx
        .select()
        .from(chapters)
        .where(eq(chapters.section_id, section.id))
        .orderBy(asc(chapters.order), asc(chapters.id));
      let order = await nextTopOrder(tx, section.book_id);
      for (const chapter of rows) {
        await tx.update(chapters).set({ section_id: null, order: order++ }).where(eq(chapters.id, chapter.id));
      }
      await tx.delete(sections).where(eq(sections.id, section.id));
    },
  );
}
