import type { Question } from "../model/types";

export type MapArrow = { id: string; from: string; to: string };
export type MapCell = { id: string; text: string };
export type MapSize = { width: number; height: number };

/** Таблица нужного размера, тексты прежних клеток остаются на местах */
export const createMatrix = ({ width, height }: MapSize, cells: MapCell[][] = []): MapCell[][] =>
  Array.from({ length: height }, (_, i) =>
    Array.from({ length: width }, (_, j) => ({ id: `${i}${j}`, text: cells[i]?.[j]?.text ?? "" }))
  );

/** У нового задания на сервере ещё ничего нет, тогда это пустая таблица два на два */
export function readConceptMap(data: Question["data"]) {
  const size = (data?.tableSize as MapSize) ?? { width: 2, height: 2 };
  return {
    size,
    matrix: createMatrix(size, data?.Cells as MapCell[][] | undefined),
    arrows: (data?.arrows as MapArrow[]) ?? [],
    color: (data?.color as string) || "red",
  };
}
