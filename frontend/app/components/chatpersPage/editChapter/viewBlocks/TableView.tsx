"use client";

import { useCallback, useMemo } from "react";
import { Widget } from "@/app/types/widget";
import ViewPlaceholder from "../ViewPlaceholder";

type TableBorderStyle = "solid" | "dashed" | "dotted" | "none";

type CellMerge = {
  row: number;
  col: number;
  rowSpan: number;
  colSpan: number;
};

type TableData = {
  rows?: number;
  columns?: number;
  borderWidth?: number;
  borderColor?: string;
  borderStyle?: TableBorderStyle;
  cellPadding?: number;
  showOuterBorder?: boolean;
  merges?: CellMerge[];
};

type TableViewProps = {
  widget: Widget;
};

function getMergeAt(row: number, col: number, merges: CellMerge[]): CellMerge | null {
  return merges.find((m) => m.row === row && m.col === col) || null;
}

function isCoveredByMerge(row: number, col: number, merges: CellMerge[]): boolean {
  return merges.some(
    (m) =>
      row >= m.row &&
      row < m.row + m.rowSpan &&
      col >= m.col &&
      col < m.col + m.colSpan &&
      !(row === m.row && col === m.col)
  );
}

export default function TableView({ widget }: TableViewProps) {
  const tableData = widget.data as TableData;

  const rows = tableData?.rows || 2;
  const columns = tableData?.columns || 2;
  const borderWidth = tableData?.borderWidth ?? 1;
  const borderColor = tableData?.borderColor || "#e5e7eb";
  const borderStyle = tableData?.borderStyle || "solid";
  const cellPadding = tableData?.cellPadding ?? 8;
  const showOuterBorder = tableData?.showOuterBorder ?? true;
  const merges: CellMerge[] = tableData?.merges || [];
  const children = widget.children || [];

  // Get widget at specific cell
  const getWidgetAtCell = useCallback(
    (row: number, col: number): Widget | null => {
      return children.find((w) => w.row === row && w.column === col) || null;
    },
    [children]
  );

  // Generate row and column arrays
  const rowArray = useMemo(() => Array.from({ length: rows }, (_, i) => i), [rows]);
  const colArray = useMemo(() => Array.from({ length: columns }, (_, i) => i), [columns]);

  // Compute border CSS
  const cellBorderStyle = useMemo(() => {
    if (borderStyle === "none") return "none";
    return `${borderWidth}px ${borderStyle} ${borderColor}`;
  }, [borderWidth, borderStyle, borderColor]);

  const outerBorderStyle = useMemo(() => {
    if (!showOuterBorder || borderStyle === "none") return "none";
    return `${borderWidth}px ${borderStyle} ${borderColor}`;
  }, [showOuterBorder, borderWidth, borderStyle, borderColor]);

  return (
    <div className="w-full overflow-x-auto">
      <div
        className="grid w-full overflow-hidden rounded-xl bg-white"
        style={{
          gridTemplateColumns: `repeat(${columns}, minmax(110px, 1fr))`,
          gridTemplateRows: `repeat(${rows}, auto)`,
          border: outerBorderStyle,
          gap: 0,
        }}
      >
        {rowArray.map((row) =>
          colArray.map((col) => {
            if (isCoveredByMerge(row, col, merges)) return null;

            const merge = getMergeAt(row, col, merges);
            const colSpan = merge?.colSpan || 1;
            const rowSpan = merge?.rowSpan || 1;
            const cellWidget = getWidgetAtCell(row, col);

            const cellRightEdge = col + colSpan;
            const cellBottomEdge = row + rowSpan;
            const showRightBorder = cellRightEdge < columns;
            const showBottomBorder = cellBottomEdge < rows;

            return (
              <div
                key={`${row}-${col}`}
                className="min-h-[40px] bg-white"
                style={{
                  gridColumn: `${col + 1} / span ${colSpan}`,
                  gridRow: `${row + 1} / span ${rowSpan}`,
                  padding: `${cellPadding}px`,
                  borderRight: showRightBorder ? cellBorderStyle : "none",
                  borderBottom: showBottomBorder ? cellBorderStyle : "none",
                }}
              >
                {cellWidget ? (
                  <ViewPlaceholder widget={cellWidget} />
                ) : (
                  <div className="w-full h-full min-h-[20px]" />
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
