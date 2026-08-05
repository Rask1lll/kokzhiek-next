import { and, asc, eq, inArray, max } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { db } from "../db/index.js";
import { blocks, questions, widgets } from "../db/schema.js";
import { isTaskType, WIDGET_TYPES } from "../lib/constants.js";
import { receiveFile, requireFile, toPublic, toStored } from "../lib/files.js";
import { fieldError, idParam, notFound, ok, parse } from "../lib/http.js";
import { localeOf, type Locale } from "../lib/i18n.js";
import { id, json, orderList, position } from "../lib/schemas.js";
import { accessBlock, accessBook, accessChapter, accessWidget } from "../services/access.js";
import type { User } from "../services/auth.js";
import { bookWithContent, chaptersInReadingOrder } from "../services/books.js";
import { recordChange } from "../services/history.js";

export const constructorRouter = Router();

type WidgetRow = typeof widgets.$inferSelect;
type BlockRow = typeof blocks.$inferSelect;
type WidgetOut = Omit<WidgetRow, "block_id"> & { children: WidgetOut[] };

const byPlace = (a: WidgetRow, b: WidgetRow) => a.column - b.column || a.row - b.row || a.id - b.id;

/** Собирает дерево: дочерние виджеты таблиц и каруселей лежат в children родителя. */
function widgetTree(rows: WidgetRow[], parentId: number | null = null): WidgetOut[] {
  return rows
    .filter((w) => w.parent_id === parentId)
    .sort(byPlace)
    .map((w) => ({
      id: w.id,
      type: w.type,
      row: w.row,
      column: w.column,
      data: toPublic(w.data),
      parent_id: w.parent_id,
      children: widgetTree(rows, w.id),
    }));
}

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

const chapterBlocks = (chapterId: number) =>
  db.select().from(blocks).where(eq(blocks.chapter_id, chapterId)).orderBy(asc(blocks.order), asc(blocks.id));

const blockWidgets = async (blockId: number) =>
  widgetTree(await db.select().from(widgets).where(eq(widgets.block_id, blockId)));

function findInTree(tree: WidgetOut[], widgetId: number): WidgetOut | undefined {
  for (const widget of tree) {
    const found = widget.id === widgetId ? widget : findInTree(widget.children, widgetId);
    if (found) return found;
  }
  return undefined;
}

async function widgetOut(widgetId: number) {
  const [row] = await db.select().from(widgets).where(eq(widgets.id, widgetId));
  const found = row && findInTree(await blockWidgets(row.block_id), widgetId);
  if (!found) throw notFound();
  return found;
}

/** Любая правка внутри главы - одно событие истории "изменено содержимое главы". */
const contentChanged = (user: User, chapter: { id: number; book_id: number; title: string }) =>
  recordChange(user, chapter.book_id, {
    type: "chapter_content",
    entity: `chapter:${chapter.id}`,
    label: chapter.title,
    merge: true,
  });

// ---------- Состояние конструктора ----------

async function constructorState(bookId: number, chapterId: number | null, locale: Locale) {
  const list = await chaptersInReadingOrder(bookId);
  const index = chapterId === null ? 0 : list.findIndex((c) => c.id === chapterId);
  if (chapterId !== null && index === -1) throw notFound();
  const current = list[index] ?? null;
  return {
    book: await bookWithContent(bookId, locale),
    current_chapter: current,
    prev_chapter: list[index - 1] ?? null,
    next_chapter: list[index + 1] ?? null,
    blocks: current ? await blocksOut(await chapterBlocks(current.id)) : [],
    available_widget_types: WIDGET_TYPES,
  };
}

constructorRouter.get("/books/:id/constructor", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "view");
  ok(res, await constructorState(book.id, null, localeOf(req)));
});

constructorRouter.get("/books/:id/constructor/chapters/:chapterId", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "view");
  ok(res, await constructorState(book.id, idParam(req, "chapterId"), localeOf(req)));
});

// ---------- Блоки ----------

const layoutType = z.string().trim().min(1).max(50);

constructorRouter.post("/chapters/:id/blocks", async (req, res) => {
  const { chapter } = await accessChapter(req.user, idParam(req), "edit");
  const body = parse(z.object({ layout_type: layoutType }), req.body);
  const [last] = await db.select({ value: max(blocks.order) }).from(blocks).where(eq(blocks.chapter_id, chapter.id));
  const [block] = await db
    .insert(blocks)
    .values({ chapter_id: chapter.id, layout_type: body.layout_type, order: (last?.value ?? 0) + 1 })
    .returning();
  await contentChanged(req.user, chapter);
  ok(res, (await blocksOut([block!]))[0], 201);
});

constructorRouter.put("/chapters/:id/blocks/order", async (req, res) => {
  const { chapter } = await accessChapter(req.user, idParam(req), "edit");
  const items = parse(orderList, req.body);
  await db.transaction(async (tx) => {
    for (const b of items) {
      await tx
        .update(blocks)
        .set({ order: b.order })
        .where(and(eq(blocks.id, b.id), eq(blocks.chapter_id, chapter.id)));
    }
  });
  await contentChanged(req.user, chapter);
  ok(res, await blocksOut(await chapterBlocks(chapter.id)));
});

constructorRouter.put("/blocks/:id", async (req, res) => {
  const { block, chapter } = await accessBlock(req.user, idParam(req), "edit");
  const body = parse(z.object({ layout_type: layoutType.optional(), style: json.optional() }), req.body);
  const [updated] = await db
    .update(blocks)
    .set({ layout_type: body.layout_type ?? block.layout_type, style: body.style ?? block.style })
    .where(eq(blocks.id, block.id))
    .returning();
  if (!updated) throw notFound();
  await contentChanged(req.user, chapter);
  ok(res, (await blocksOut([updated]))[0]);
});

constructorRouter.delete("/blocks/:id", async (req, res) => {
  const { block, chapter } = await accessBlock(req.user, idParam(req), "edit");
  await db.delete(blocks).where(eq(blocks.id, block.id));
  await contentChanged(req.user, chapter);
  ok(res);
});

// ---------- Виджеты ----------

constructorRouter.post("/blocks/:id/widgets", async (req, res) => {
  const { block, chapter } = await accessBlock(req.user, idParam(req), "edit");
  const file = await receiveFile(req, res, "file", "media");
  // В multipart числа приходят строками, а data нет вовсе
  const place = req.is("multipart/form-data") ? z.coerce.number().pipe(position) : position;
  const body = parse(
    z.object({
      type: z.enum(WIDGET_TYPES),
      data: json.default({}),
      row: place.default(0),
      column: place.default(0),
      parent_id: id.nullish(),
    }),
    req.body,
  );
  if (body.parent_id) {
    const [parent] = await db
      .select()
      .from(widgets)
      .where(and(eq(widgets.id, body.parent_id), eq(widgets.block_id, block.id)));
    if (!parent) throw fieldError("parent_id", "v_invalid");
  }
  const widgetId = await db.transaction(async (tx) => {
    const [widget] = await tx
      .insert(widgets)
      .values({
        block_id: block.id,
        parent_id: body.parent_id ?? null,
        type: body.type,
        row: body.row,
        column: body.column,
        data: { ...toStored(body.data), ...(file && { url: file }) },
      })
      .returning();
    // Редакторы заданий сами вопрос не создают: ждут, что он уже есть у виджета
    if (isTaskType(body.type)) await tx.insert(questions).values({ widget_id: widget!.id, type: body.type });
    return widget!.id;
  });
  await contentChanged(req.user, chapter);
  ok(res, await widgetOut(widgetId), 201);
});

constructorRouter.put("/widgets/:id", async (req, res) => {
  const { widget, chapter } = await accessWidget(req.user, idParam(req), "edit");
  const body = parse(
    z.object({ data: json.optional(), row: position.optional(), column: position.optional() }),
    req.body,
  );
  await db
    .update(widgets)
    .set({
      data: body.data ? toStored(body.data) : widget.data,
      row: body.row ?? widget.row,
      column: body.column ?? widget.column,
    })
    .where(eq(widgets.id, widget.id));
  await contentChanged(req.user, chapter);
  ok(res, await widgetOut(widget.id));
});

constructorRouter.post("/widgets/:id", async (req, res) => {
  const { widget, chapter } = await accessWidget(req.user, idParam(req), "edit");
  const url = await requireFile(req, res, "file", "media");
  await db
    .update(widgets)
    .set({ data: { ...widget.data, url } })
    .where(eq(widgets.id, widget.id));
  await contentChanged(req.user, chapter);
  ok(res, await widgetOut(widget.id));
});

constructorRouter.delete("/widgets/:id", async (req, res) => {
  const { widget, chapter } = await accessWidget(req.user, idParam(req), "edit");
  await db.delete(widgets).where(eq(widgets.id, widget.id));
  await contentChanged(req.user, chapter);
  ok(res);
});

constructorRouter.put("/widgets/:id/move-to-block", async (req, res) => {
  const { widget, chapter, book } = await accessWidget(req.user, idParam(req), "edit");
  const body = parse(z.object({ block_id: id, row: position, column: position }), req.body);
  const target = await accessBlock(req.user, body.block_id, "edit");
  // Между книгами виджеты не переносим: на этом держится история
  if (target.book.id !== book.id) throw fieldError("block_id", "v_invalid");
  await db.transaction(async (tx) => {
    await tx
      .update(widgets)
      .set({ block_id: body.block_id, row: body.row, column: body.column, parent_id: null })
      .where(eq(widgets.id, widget.id));
    // Дочерние виджеты переезжают вместе с контейнером
    let parents = [widget.id];
    while (parents.length) {
      const moved = await tx
        .update(widgets)
        .set({ block_id: body.block_id })
        .where(inArray(widgets.parent_id, parents))
        .returning({ id: widgets.id });
      parents = moved.map((w) => w.id);
    }
  });
  await contentChanged(req.user, chapter);
  if (target.chapter.id !== chapter.id) await contentChanged(req.user, target.chapter);
  ok(res, await widgetOut(widget.id));
});

constructorRouter.put("/blocks/:id/widgets/reorder", async (req, res) => {
  const { block, chapter } = await accessBlock(req.user, idParam(req), "edit");
  const items = parse(orderList, req.body);
  await db.transaction(async (tx) => {
    for (const w of items) {
      await tx
        .update(widgets)
        .set({ row: w.order })
        .where(and(eq(widgets.id, w.id), eq(widgets.block_id, block.id)));
    }
  });
  await contentChanged(req.user, chapter);
  ok(res, await blockWidgets(block.id));
});

constructorRouter.put("/blocks/:id/widgets/swap", async (req, res) => {
  const { block, chapter } = await accessBlock(req.user, idParam(req), "edit");
  const body = parse(z.object({ first_id: id, second_id: id }), req.body);
  await db.transaction(async (tx) => {
    const rows = await tx
      .select()
      .from(widgets)
      .where(and(eq(widgets.block_id, block.id), inArray(widgets.id, [body.first_id, body.second_id])));
    const [a, b] = rows;
    if (!a || !b) throw notFound();
    await tx.update(widgets).set({ row: b.row, column: b.column }).where(eq(widgets.id, a.id));
    await tx.update(widgets).set({ row: a.row, column: a.column }).where(eq(widgets.id, b.id));
  });
  await contentChanged(req.user, chapter);
  ok(res, await blockWidgets(block.id));
});

constructorRouter.put("/widgets/:id/children/reorder", async (req, res) => {
  const { widget, chapter } = await accessWidget(req.user, idParam(req), "edit");
  const items = parse(z.array(z.object({ id, row: position, column: position })).max(5000), req.body);
  await db.transaction(async (tx) => {
    for (const w of items) {
      await tx
        .update(widgets)
        .set({ row: w.row, column: w.column })
        .where(and(eq(widgets.id, w.id), eq(widgets.parent_id, widget.id)));
    }
  });
  await contentChanged(req.user, chapter);
  ok(res, (await widgetOut(widget.id)).children);
});
