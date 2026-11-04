import type { Widget } from "../model/widget";

// Получить дефолтные ширины колонок в процентах на основе layout_type
export function getDefaultColumnWidths(layoutCode: string): number[] {
  switch (layoutCode) {
    case "left_wide":
    case "hero":
      return [70, 30];

    case "right_wide":
      return [30, 70];

    case "sidebar_left":
      return [25, 75];

    case "sidebar_right":
      return [75, 25];

    case "two_equal":
    case "split":
    case "two_rows":
      return [50, 50];

    case "three_cols":
    case "2-column":
      return [33.33, 33.33, 33.34];

    case "three_center_wide":
      return [25, 50, 25];

    case "four_cols":
      return [25, 25, 25, 25];

    default:
      return [100];
  }
}

export function getColumnsCount(layoutCode: string): number {
  switch (layoutCode) {
    case "full":
    case "single":
      return 1;
    case "two_equal":
    case "split":
    case "two_rows":
      return 2;
    case "left_wide":
    case "hero":
    case "right_wide":
    case "sidebar_left":
    case "sidebar_right":
      return 2;
    case "three_cols":
    case "2-column":
    case "three_center_wide":
      return 3;
    case "four_cols":
      return 4;
    default:
      return 1;
  }
}

export function groupWidgetsByColumn(
  widgets: Widget[],
  columnsCount: number
): Map<number, Widget[]> {
  const grouped = new Map<number, Widget[]>();

  // Initialize all columns
  for (let i = 0; i < columnsCount; i++) {
    grouped.set(i, []);
  }

  // Group widgets by column
  widgets.forEach((widget) => {
    const col = widget.column;
    if (col >= 0 && col < columnsCount) {
      const columnWidgets = grouped.get(col) || [];
      columnWidgets.push(widget);
      grouped.set(col, columnWidgets);
    }
  });

  // Sort each column's widgets by row
  grouped.forEach((columnWidgets, col) => {
    grouped.set(
      col,
      columnWidgets.sort((a, b) => a.row - b.row)
    );
  });

  return grouped;
}

export function getNextRow(columnWidgets: Widget[]): number {
  if (columnWidgets.length === 0) return 0;
  return Math.max(...columnWidgets.map((w) => w.row)) + 1;
}
