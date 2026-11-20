import type { widgets } from "../../shared/db/schema.js";
import { toPublic } from "../../shared/storage.js";

export type WidgetRow = typeof widgets.$inferSelect;
export type WidgetOut = Omit<WidgetRow, "block_id"> & { children: WidgetOut[] };

const byPlace = (a: WidgetRow, b: WidgetRow) => a.column - b.column || a.row - b.row || a.id - b.id;

/** Собирает дерево: дочерние виджеты таблиц и каруселей лежат в children родителя. */
export function widgetTree(rows: WidgetRow[], parentId: number | null = null): WidgetOut[] {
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

export function findInTree(tree: WidgetOut[], widgetId: number): WidgetOut | undefined {
  for (const widget of tree) {
    const found = widget.id === widgetId ? widget : findInTree(widget.children, widgetId);
    if (found) return found;
  }
  return undefined;
}
