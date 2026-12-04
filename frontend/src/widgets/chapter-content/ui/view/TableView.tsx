"use client";

import type { Widget } from "@/entities/block";
import { getMergeAt, isCoveredByMerge, readTable } from "../../lib/tableCells";
import { WidgetView } from "../WidgetView";

export function TableView({ widget }: { widget: Widget }) {
  const table = readTable(widget.data);
  const { rows, columns, merges } = table;
  const children = widget.children ?? [];
  const border = table.borderStyle === "none" ? "none" : `${table.borderWidth}px ${table.borderStyle} ${table.borderColor}`;

  return (
    <div className="w-full overflow-x-auto">
      <div
        className="grid w-full overflow-hidden rounded-xl bg-white"
        style={{
          gridTemplateColumns: `repeat(${columns}, minmax(110px, 1fr))`,
          gridTemplateRows: `repeat(${rows}, auto)`,
          border: table.showOuterBorder ? border : "none",
          gap: 0,
        }}
      >
        {Array.from({ length: rows }, (_, row) =>
          Array.from({ length: columns }, (_, col) => {
            if (isCoveredByMerge(row, col, merges)) return null;

            const merge = getMergeAt(row, col, merges);
            const colSpan = merge?.colSpan || 1;
            const rowSpan = merge?.rowSpan || 1;
            const cellWidget = children.find((w) => w.row === row && w.column === col);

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
                  padding: `${table.cellPadding}px`,
                  borderRight: showRightBorder ? border : "none",
                  borderBottom: showBottomBorder ? border : "none",
                }}
              >
                {cellWidget ? (
                  <WidgetView widget={cellWidget} />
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
