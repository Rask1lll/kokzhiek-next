import { useCallback, useEffect, useState } from "react";
import { cellKey, type CellMerge, getCellKeys, keysInRect, rectOf } from "../lib/tableCells";

/** Режим выделения ячеек: щелчок добавляет или убирает, с Shift тянет прямоугольник. Esc выходит */
export function useCellSelection(merges: CellMerge[]) {
  const [active, setActive] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [anchor, setAnchor] = useState<string | null>(null);

  const stop = useCallback(() => {
    setActive(false);
    setSelected(new Set());
    setAnchor(null);
  }, []);

  useEffect(() => {
    if (!active) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") stop();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [active, stop]);

  const toggleCell = (row: number, col: number, extend: boolean) => {
    if (!active) return;
    const next = new Set(selected);
    const key = cellKey(row, col);
    const range = extend && anchor ? rectOf([anchor, key]) : null;

    if (range) {
      keysInRect(range).forEach((k) => next.add(k));
    } else {
      const cell = getCellKeys(row, col, merges);
      const wasSelected = next.has(cell[0]);
      cell.forEach((k) => (wasSelected ? next.delete(k) : next.add(k)));
      setAnchor(key);
    }
    setSelected(next);
  };

  return { active, selected, toggleCell, stop, toggle: () => (active ? stop() : setActive(true)) };
}
