type Direction = "horizontal" | "vertical" | "diagonal" | null;

/** В какую сторону идёт шаг между соседними клетками. null, если клетки не рядом */
function directionOf(from: number, to: number, size: number): Direction {
  const rows = Math.abs(Math.floor(to / size) - Math.floor(from / size));
  const columns = Math.abs((to % size) - (from % size));
  if (rows > 1 || columns > 1 || rows + columns === 0) return null;
  if (rows === 0) return "horizontal";
  return columns === 0 ? "vertical" : "diagonal";
}

/** Можно ли продолжить слово этой клеткой: соседняя и в ту же сторону, что и начали */
export function canExtend(selected: number[], index: number, size: number): boolean {
  if (selected.length === 0) return true;
  const direction = directionOf(selected[selected.length - 1], index, size);
  if (selected.length === 1) return direction !== null;
  return direction !== null && direction === directionOf(selected[0], selected[1], size);
}
