import { and, eq, type SQL } from "drizzle-orm";
import type { User } from "../../shared/current-user.js";
import type { Tx } from "../../shared/db/index.js";
import { chapters, sections } from "../../shared/db/schema.js";
import type { OrderList } from "../../shared/schemas.js";
import { changeBook } from "../changes/index.js";
import type { ContentOrder } from "./outline.schemas.js";

const reorder = (user: User, bookId: number, work: (tx: Tx) => Promise<void>) =>
  changeBook(user, bookId, { type: "content_reordered", entity: "content", merge: true }, work);

/** Чужие id из запроса просто не находятся: каждое условие ограничено книгой или разделом. */
async function orderChapters(tx: Tx, items: OrderList, scope: SQL) {
  for (const { id, order } of items) {
    await tx.update(chapters).set({ order }).where(and(eq(chapters.id, id), scope));
  }
}

export const reorderSections = (user: User, bookId: number, items: OrderList) =>
  reorder(user, bookId, async (tx) => {
    for (const { id, order } of items) {
      await tx.update(sections).set({ order }).where(and(eq(sections.id, id), eq(sections.book_id, bookId)));
    }
  });

export const reorderBookChapters = (user: User, bookId: number, items: OrderList) =>
  reorder(user, bookId, (tx) => orderChapters(tx, items, eq(chapters.book_id, bookId)));

export const reorderSectionChapters = (user: User, section: { id: number; book_id: number }, items: OrderList) =>
  reorder(user, section.book_id, (tx) => orderChapters(tx, items, eq(chapters.section_id, section.id)));

/** Раскладывает книгу целиком: главы могут переехать в другой раздел или выйти из него. */
export const reorderContent = (user: User, bookId: number, items: ContentOrder) =>
  reorder(user, bookId, async (tx) => {
    const own = await tx.select({ id: sections.id }).from(sections).where(eq(sections.book_id, bookId));
    const ownIds = new Set(own.map((s) => s.id));
    const place = (chapterId: number, order: number, section_id: number | null) =>
      tx
        .update(chapters)
        .set({ order, section_id })
        .where(and(eq(chapters.id, chapterId), eq(chapters.book_id, bookId)));
    for (const item of items) {
      if (item.type === "chapter") {
        await place(item.id, item.order, null);
      } else if (ownIds.has(item.id)) {
        await tx.update(sections).set({ order: item.order }).where(eq(sections.id, item.id));
        for (const chapter of item.chapters ?? []) await place(chapter.id, chapter.order, item.id);
      }
    }
  });
