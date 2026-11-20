import { and, eq, inArray } from "drizzle-orm";
import { isTaskType } from "../../shared/constants.js";
import type { User } from "../../shared/current-user.js";
import { db, type Tx } from "../../shared/db/index.js";
import { widgets } from "../../shared/db/schema.js";
import { fieldError, notFound } from "../../shared/errors.js";
import type { OrderList } from "../../shared/schemas.js";
import { toStored } from "../../shared/storage.js";
import type { accessBlock, accessWidget } from "../access/index.js";
import { changeChapter, markChapterChanged } from "../changes/index.js";
import { createBlankQuestion } from "../questions/index.js";
import type { ChildrenOrder, MoveInput, SwapInput, WidgetInput, WidgetPatch } from "./constructor.schemas.js";
import { findInTree, widgetTree } from "./widget-tree.js";

type BlockPlace = Awaited<ReturnType<typeof accessBlock>>;
type WidgetPlace = Awaited<ReturnType<typeof accessWidget>>;

const blockWidgets = async (blockId: number) =>
  widgetTree(await db.select().from(widgets).where(eq(widgets.block_id, blockId)));

async function widgetOut(widgetId: number) {
  const [row] = await db.select().from(widgets).where(eq(widgets.id, widgetId));
  const found = row && findInTree(await blockWidgets(row.block_id), widgetId);
  if (!found) throw notFound();
  return found;
}

async function checkParent(blockId: number, parentId: number | null | undefined) {
  if (!parentId) return;
  const [parent] = await db
    .select()
    .from(widgets)
    .where(and(eq(widgets.id, parentId), eq(widgets.block_id, blockId)));
  if (!parent) throw fieldError("parent_id", "v_invalid");
}

export async function createWidget(user: User, { block, chapter }: BlockPlace, input: WidgetInput, url: string | null) {
  await checkParent(block.id, input.parent_id);
  const widgetId = await changeChapter(user, chapter, async (tx) => {
    const [widget] = await tx
      .insert(widgets)
      .values({
        block_id: block.id,
        parent_id: input.parent_id ?? null,
        type: input.type,
        row: input.row,
        column: input.column,
        data: { ...toStored(input.data), ...(url && { url }) },
      })
      .returning();
    if (isTaskType(input.type)) await createBlankQuestion(tx, widget!.id, input.type);
    return widget!.id;
  });
  return widgetOut(widgetId);
}

export async function updateWidget(user: User, { widget, chapter }: WidgetPlace, input: WidgetPatch) {
  await changeChapter(user, chapter, (tx) =>
    tx
      .update(widgets)
      .set({
        data: input.data ? toStored(input.data) : widget.data,
        row: input.row ?? widget.row,
        column: input.column ?? widget.column,
      })
      .where(eq(widgets.id, widget.id)),
  );
  return widgetOut(widget.id);
}

export const setWidgetFile = (user: User, place: WidgetPlace, url: string) =>
  updateWidget(user, place, { data: { ...place.widget.data, url } });

export const deleteWidget = (user: User, { widget, chapter }: WidgetPlace) =>
  changeChapter(user, chapter, (tx) => tx.delete(widgets).where(eq(widgets.id, widget.id)));

/** Дочерние виджеты переезжают вместе с контейнером. */
async function moveChildren(tx: Tx, parentId: number, blockId: number) {
  let parents = [parentId];
  while (parents.length) {
    const moved = await tx
      .update(widgets)
      .set({ block_id: blockId })
      .where(inArray(widgets.parent_id, parents))
      .returning({ id: widgets.id });
    parents = moved.map((w) => w.id);
  }
}

export async function moveWidget(
  user: User,
  { widget, chapter, book }: WidgetPlace,
  target: BlockPlace,
  input: MoveInput,
) {
  // Между книгами виджеты не переносим: на этом держится история
  if (target.book.id !== book.id) throw fieldError("block_id", "v_invalid");
  await changeChapter(user, target.chapter, async (tx) => {
    await tx.update(widgets).set({ ...input, parent_id: null }).where(eq(widgets.id, widget.id));
    await moveChildren(tx, widget.id, input.block_id);
    if (target.chapter.id !== chapter.id) await markChapterChanged(tx, user, chapter);
  });
  return widgetOut(widget.id);
}

export async function reorderWidgets(user: User, { block, chapter }: BlockPlace, items: OrderList) {
  await changeChapter(user, chapter, async (tx) => {
    for (const { id, order } of items) {
      await tx.update(widgets).set({ row: order }).where(and(eq(widgets.id, id), eq(widgets.block_id, block.id)));
    }
  });
  return blockWidgets(block.id);
}

export async function swapWidgets(user: User, { block, chapter }: BlockPlace, { first_id, second_id }: SwapInput) {
  await changeChapter(user, chapter, async (tx) => {
    const [a, b] = await tx
      .select()
      .from(widgets)
      .where(and(eq(widgets.block_id, block.id), inArray(widgets.id, [first_id, second_id])));
    if (!a || !b) throw notFound();
    await tx.update(widgets).set({ row: b.row, column: b.column }).where(eq(widgets.id, a.id));
    await tx.update(widgets).set({ row: a.row, column: a.column }).where(eq(widgets.id, b.id));
  });
  return blockWidgets(block.id);
}

export async function reorderChildren(user: User, { widget, chapter }: WidgetPlace, items: ChildrenOrder) {
  await changeChapter(user, chapter, async (tx) => {
    for (const { id, row, column } of items) {
      await tx.update(widgets).set({ row, column }).where(and(eq(widgets.id, id), eq(widgets.parent_id, widget.id)));
    }
  });
  return (await widgetOut(widget.id)).children;
}
