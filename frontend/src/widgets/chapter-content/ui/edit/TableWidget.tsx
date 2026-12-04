"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { PiGear, PiPlus, PiTrash } from "react-icons/pi";
import { createWidget, deleteWidget, useBlocksStore, type Widget, type WidgetData } from "@/entities/block";
import { useModalWindowStore } from "@/shared/lib/modal";
import {
  addMerge,
  canMergeCells,
  canSplitCell,
  cellKey,
  fitMerges,
  getMergeAt,
  isCoveredByMerge,
  readTable,
  rectOf,
} from "../../lib/tableCells";
import { useCellSelection } from "../../model/useCellSelection";
import { WidgetEditor } from "../WidgetEditor";
import { WidgetListModal } from "../WidgetListModal";
import { TableMergeControls } from "./TableMergeControls";
import { TableSettings } from "./TableSettings";

type TableWidgetProps = {
  widget: Widget;
  blockId: number;
  onUpdate: (data: WidgetData) => void;
};

export function TableWidget({ widget, blockId, onUpdate }: TableWidgetProps) {
  const t = useTranslations("blockEditor");
  const tUi = useTranslations("editorUi");
  const { addChildWidgetLocal, removeChildWidgetLocal } = useBlocksStore();
  const { addContent, removeContent } = useModalWindowStore();
  const [showSettings, setShowSettings] = useState(false);

  const table = readTable(widget.data);
  const { rows, columns, merges } = table;
  const children = widget.children ?? [];
  const selection = useCellSelection(merges);
  const border = table.borderStyle === "none" ? "none" : `${table.borderWidth}px ${table.borderStyle} ${table.borderColor}`;

  const widgetAt = (row: number, col: number) => children.find((w) => w.row === row && w.column === col);

  const removeWidgets = async (removed: Widget[]) => {
    for (const child of removed) {
      await deleteWidget(child.id);
      removeChildWidgetLocal(widget.id, child.id);
    }
  };

  const handleRemoveRow = async () => {
    await removeWidgets(children.filter((w) => w.row === rows - 1));
    onUpdate({ ...widget.data, rows: rows - 1, merges: fitMerges(merges, rows - 1, columns) });
  };

  const handleRemoveColumn = async () => {
    await removeWidgets(children.filter((w) => w.column === columns - 1));
    onUpdate({ ...widget.data, columns: columns - 1, merges: fitMerges(merges, rows, columns - 1) });
  };

  /** Остаётся содержимое левой верхней ячейки, остальное удаляется */
  const handleMerge = async () => {
    const rect = rectOf(selection.selected);
    if (!rect) return;
    const { minRow, maxRow, minCol, maxCol } = rect;
    await removeWidgets(
      children.filter(
        ({ row, column }) =>
          row >= minRow &&
          row <= maxRow &&
          column >= minCol &&
          column <= maxCol &&
          !(row === minRow && column === minCol)
      )
    );
    onUpdate({ ...widget.data, merges: addMerge(merges, rect) });
    selection.stop();
  };

  const handleSplit = () => {
    const rect = rectOf(selection.selected);
    if (!rect) return;
    onUpdate({ ...widget.data, merges: merges.filter((m) => m.row !== rect.minRow || m.col !== rect.minCol) });
    selection.stop();
  };

  const handleAddWidget = (row: number, column: number) =>
    addContent(
      <WidgetListModal
        onSelect={async (type) => {
          removeContent();
          const result = await createWidget(blockId, { type, row, column, parent_id: widget.id });
          if (result.success) addChildWidgetLocal(widget.id, result.data);
        }}
      />
    );

  return (
    <div className="w-full">
      {/* Controls */}
      <div className="mb-3 mr-11 flex flex-wrap gap-2">
        <button
          onClick={() => onUpdate({ ...widget.data, rows: rows + 1 })}
          className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-slate-300 bg-white px-3 text-sm font-semibold text-blue-700 transition-colors hover:border-slate-400"
        >
          <PiPlus className="w-4 h-4" />
          {t("addRow")}
        </button>
        <button
          onClick={() => onUpdate({ ...widget.data, columns: columns + 1 })}
          className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-slate-300 bg-white px-3 text-sm font-semibold text-blue-700 transition-colors hover:border-slate-400"
        >
          <PiPlus className="w-4 h-4" />
          {t("addColumn")}
        </button>
        {rows > 1 && (
          <button
            onClick={handleRemoveRow}
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] px-3 text-sm font-semibold text-slate-600 transition-colors hover:bg-red-50 hover:text-red-700"
          >
            <PiTrash className="w-4 h-4" />
            {t("removeRow")}
          </button>
        )}
        {columns > 1 && (
          <button
            onClick={handleRemoveColumn}
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] px-3 text-sm font-semibold text-slate-600 transition-colors hover:bg-red-50 hover:text-red-700"
          >
            <PiTrash className="w-4 h-4" />
            {t("removeColumn")}
          </button>
        )}
        <button
          onClick={() => setShowSettings(!showSettings)}
          className={`inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-3 text-sm font-semibold transition-colors ${
            showSettings
              ? "border-blue-700 bg-ice text-blue-700"
              : "border-slate-300 bg-white text-slate-700 hover:border-slate-400"
          }`}
        >
          <PiGear className="w-4 h-4" />
          {t("tableBorderSettings")}
        </button>
      </div>

      {showSettings && (
        <TableSettings table={table} onChange={(patch) => onUpdate({ ...widget.data, ...patch })}>
          <TableMergeControls
            active={selection.active}
            onToggle={selection.toggle}
            onMerge={canMergeCells(selection.selected) ? handleMerge : undefined}
            onSplit={canSplitCell(selection.selected, merges) ? handleSplit : undefined}
          />
        </TableSettings>
      )}

      {/* Table */}
      <div
        className="grid overflow-x-auto rounded-xl bg-white"
        style={{
          gridTemplateColumns: `repeat(${columns}, minmax(140px, 1fr))`,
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
            const cellWidget = widgetAt(row, col);
            const isSelected = selection.selected.has(cellKey(row, col));

            return (
              <div
                key={cellKey(row, col)}
                className={`min-h-[80px] relative group transition-colors ${
                  selection.active
                    ? `cursor-pointer ${isSelected ? "bg-ice ring-2 ring-blue-700 ring-inset z-10" : "bg-white hover:bg-ice/50"}`
                    : "bg-white"
                }`}
                style={{
                  gridColumn: `${col + 1} / span ${colSpan}`,
                  gridRow: `${row + 1} / span ${rowSpan}`,
                  padding: `${table.cellPadding}px`,
                  borderRight: col + colSpan < columns ? border : "none",
                  borderBottom: row + rowSpan < rows ? border : "none",
                }}
                onClick={(e) => {
                  if (selection.active) {
                    e.stopPropagation();
                    selection.toggleCell(row, col, e.shiftKey);
                  }
                }}
              >
                {/* Overlay to block interactions in merge mode */}
                {selection.active && (
                  <div className="absolute inset-0 z-20" />
                )}
                {cellWidget ? (
                  <div className="w-full h-full relative">
                    <WidgetEditor
                      blockId={blockId}
                      column={col}
                      widget={cellWidget}
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    aria-label={tUi("addWidget")}
                    onClick={(e) => {
                      if (selection.active) return;
                      e.stopPropagation();
                      handleAddWidget(row, col);
                    }}
                    className={`w-full h-full min-h-[60px] flex items-center justify-center rounded-lg border-2 border-dashed border-slate-300 transition-colors ${
                      selection.active ? "pointer-events-none text-slate-500" : "text-slate-500 hover:border-blue-700 hover:bg-ice/50 hover:text-blue-700"
                    }`}
                  >
                    <PiPlus className="w-6 h-6" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
