import type { WidgetData } from "@/entities/block";

export type TableBorderStyle = "solid" | "dashed" | "dotted" | "none";
export type CellMerge = { row: number; col: number; rowSpan: number; colSpan: number };

export type TableData = {
  rows: number;
  columns: number;
  borderWidth: number;
  borderColor: string;
  borderStyle: TableBorderStyle;
  cellPadding: number;
  showOuterBorder: boolean;
  merges: CellMerge[];
};

type Rect = { minRow: number; maxRow: number; minCol: number; maxCol: number };

export function readTable(data: WidgetData | undefined): TableData {
  const table = (data ?? {}) as Partial<TableData>;
  return {
    rows: table.rows || 2,
    columns: table.columns || 2,
    borderWidth: table.borderWidth ?? 1,
    borderColor: table.borderColor || "#e5e7eb",
    borderStyle: table.borderStyle || "solid",
    cellPadding: table.cellPadding ?? 8,
    showOuterBorder: table.showOuterBorder ?? true,
    merges: table.merges || [],
  };
}

export const cellKey = (row: number, col: number) => `${row}-${col}`;

export const getMergeAt = (row: number, col: number, merges: CellMerge[]) =>
  merges.find((m) => m.row === row && m.col === col) ?? null;

/** Ячейка спрятана под соседней объединённой, рисовать её не надо */
export const isCoveredByMerge = (row: number, col: number, merges: CellMerge[]) =>
  merges.some(
    (m) =>
      row >= m.row &&
      row < m.row + m.rowSpan &&
      col >= m.col &&
      col < m.col + m.colSpan &&
      !(row === m.row && col === m.col)
  );

export function keysInRect({ minRow, maxRow, minCol, maxCol }: Rect): string[] {
  const keys: string[] = [];
  for (let row = minRow; row <= maxRow; row++) {
    for (let col = minCol; col <= maxCol; col++) keys.push(cellKey(row, col));
  }
  return keys;
}

/** Все клетки, которые занимает ячейка с учётом объединения */
export function getCellKeys(row: number, col: number, merges: CellMerge[]): string[] {
  const { rowSpan, colSpan } = getMergeAt(row, col, merges) ?? { rowSpan: 1, colSpan: 1 };
  return keysInRect({ minRow: row, maxRow: row + rowSpan - 1, minCol: col, maxCol: col + colSpan - 1 });
}

export function rectOf(keys: Iterable<string>): Rect | null {
  const cells = [...keys].map((key) => key.split("-").map(Number));
  if (cells.length === 0) return null;
  const rows = cells.map(([row]) => row);
  const cols = cells.map(([, col]) => col);
  return { minRow: Math.min(...rows), maxRow: Math.max(...rows), minCol: Math.min(...cols), maxCol: Math.max(...cols) };
}

/** Объединить можно только сплошной прямоугольник из двух и более клеток */
export function canMergeCells(selected: Set<string>): boolean {
  const rect = rectOf(selected);
  return rect !== null && selected.size > 1 && keysInRect(rect).length === selected.size;
}

/** Разделить можно, когда выделена ровно одна объединённая ячейка */
export function canSplitCell(selected: Set<string>, merges: CellMerge[]): boolean {
  const rect = rectOf(selected);
  const merge = rect && getMergeAt(rect.minRow, rect.minCol, merges);
  return !!merge && selected.size === merge.rowSpan * merge.colSpan;
}

export function addMerge(merges: CellMerge[], { minRow, maxRow, minCol, maxCol }: Rect): CellMerge[] {
  const untouched = merges.filter(
    (m) => m.row + m.rowSpan <= minRow || m.row > maxRow || m.col + m.colSpan <= minCol || m.col > maxCol
  );
  return [...untouched, { row: minRow, col: minCol, rowSpan: maxRow - minRow + 1, colSpan: maxCol - minCol + 1 }];
}

/** Объединения, которые помещаются в уменьшенную таблицу */
export const fitMerges = (merges: CellMerge[], rows: number, columns: number) =>
  merges.filter((m) => m.row + m.rowSpan <= rows && m.col + m.colSpan <= columns);
