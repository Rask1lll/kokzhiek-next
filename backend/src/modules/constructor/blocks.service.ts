import { and, asc, eq, inArray, max } from "drizzle-orm";
import type { User } from "../../shared/current-user.js";
import { db } from "../../shared/db/index.js";
import { blocks, widgets } from "../../shared/db/schema.js";
import { notFound } from "../../shared/errors.js";
import type { OrderList } from "../../shared/schemas.js";
import type { accessBlock, accessChapter } from "../access/index.js";
import { changeChapter } from "../changes/index.js";
import type { BlockPatch } from "./constructor.schemas.js";
import { widgetTree } from "./widget-tree.js";

type BlockRow = typeof blocks.$inferSelect;
type Chapter = Awaited<ReturnType<typeof accessChapter>>["chapter"];
type BlockPlace = Awaited<ReturnType<typeof accessBlock>>;

async function blocksOut(rows: BlockRow[]) {
  const all = rows.length
    ? await db.select().from(widgets).where(inArray(widgets.block_id, rows.map((b) => b.id)))
    : [];
  return rows.map((b) => ({
    id: b.id,
    layout_type: b.layout_type,
    order: b.order,
    style: b.style,
    widgets: widgetTree(all.filter((w) => w.block_id === b.id)),
  }));
}

export async function chapterBlocks(chapterId: number) {
  return blocksOut(
    await db.select().from(blocks).where(eq(blocks.chapter_id, chapterId)).orderBy(asc(blocks.order), asc(blocks.id)),
  );
}

export async function createBlock(user: User, chapter: Chapter, layout_type: string) {
  const block = await changeChapter(user, chapter, async (tx) => {
    const [last] = await tx.select({ value: max(blocks.order) }).from(blocks).where(eq(blocks.chapter_id, chapter.id));
    const [created] = await tx
      .insert(blocks)
      .values({ chapter_id: chapter.id, layout_type, order: (last?.value ?? 0) + 1 })
      .returning();
    return created!;
  });
  return (await blocksOut([block]))[0];
}

export async function updateBlock(user: User, { block, chapter }: BlockPlace, input: BlockPatch) {
  const updated = await changeChapter(user, chapter, async (tx) => {
    const [row] = await tx
      .update(blocks)
      .set({ layout_type: input.layout_type ?? block.layout_type, style: input.style ?? block.style })
      .where(eq(blocks.id, block.id))
      .returning();
    if (!row) throw notFound();
    return row;
  });
  return (await blocksOut([updated]))[0];
}

export async function reorderBlocks(user: User, chapter: Chapter, items: OrderList) {
  await changeChapter(user, chapter, async (tx) => {
    for (const { id, order } of items) {
      await tx.update(blocks).set({ order }).where(and(eq(blocks.id, id), eq(blocks.chapter_id, chapter.id)));
    }
  });
  return chapterBlocks(chapter.id);
}

export const deleteBlock = (user: User, { block, chapter }: BlockPlace) =>
  changeChapter(user, chapter, (tx) => tx.delete(blocks).where(eq(blocks.id, block.id)));
