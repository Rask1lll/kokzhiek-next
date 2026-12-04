"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { TableBorderStyle, TableData } from "../../lib/tableCells";

const BORDER_COLORS = [
  { value: "#e5e7eb", label: "Серый" },
  { value: "#3b82f6", label: "Синий" },
  { value: "#10b981", label: "Зелёный" },
  { value: "#f59e0b", label: "Оранжевый" },
  { value: "#ef4444", label: "Красный" },
  { value: "#8b5cf6", label: "Фиолетовый" },
  { value: "#000000", label: "Чёрный" },
];

type TableSettingsProps = {
  table: TableData;
  onChange: (patch: Partial<TableData>) => void;
  /** Объединение ячеек, идёт последним */
  children: ReactNode;
};

export function TableSettings({ table, onChange, children }: TableSettingsProps) {
  const t = useTranslations("blockEditor");
  const { borderWidth, borderColor, borderStyle, cellPadding, showOuterBorder } = table;

  return (
    <div className="mb-3 space-y-4 rounded-xl bg-slate-50 p-4">
      {/* Border Width */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="w-32 shrink-0 text-sm font-medium text-slate-700">{t("tableBorderWidth")}</label>
        <input
          type="range"
          min="0"
          max="5"
          value={borderWidth}
          onChange={(e) => onChange({ borderWidth: Number(e.target.value) })}
          className="min-w-32 max-w-xs flex-1 cursor-pointer accent-blue-700"
        />
        <span className="w-10 text-sm text-slate-600">{borderWidth}px</span>
      </div>

      {/* Border Style */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="w-32 shrink-0 text-sm font-medium text-slate-700">{t("tableBorderStyle")}</label>
        <div className="flex flex-wrap gap-2">
          {(["solid", "dashed", "dotted", "none"] as TableBorderStyle[]).map((style) => (
            <button
              key={style}
              onClick={() => onChange({ borderStyle: style })}
              className={`h-9 rounded-[10px] border px-3 text-sm font-semibold transition-colors ${
                borderStyle === style
                  ? "border-blue-700 bg-blue-700 text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:border-blue-700"
              }`}
            >
              {t(`tableBorderStyle_${style}`)}
            </button>
          ))}
        </div>
      </div>

      {/* Border Color */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="w-32 shrink-0 text-sm font-medium text-slate-700">{t("tableBorderColor")}</label>
        <div className="flex gap-2 flex-wrap">
          {BORDER_COLORS.map((color) => (
            <button
              key={color.value}
              onClick={() => onChange({ borderColor: color.value })}
              className={`size-9 rounded-lg border transition-shadow ${
                borderColor === color.value
                  ? "border-white ring-2 ring-blue-700"
                  : "border-slate-300 hover:ring-2 hover:ring-slate-300"
              }`}
              style={{ backgroundColor: color.value }}
              title={color.label}
            />
          ))}
          <input
            type="color"
            value={borderColor}
            onChange={(e) => onChange({ borderColor: e.target.value })}
            className="h-9 w-12 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
            title={t("customColor")}
          />
        </div>
      </div>

      {/* Cell Padding */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="w-32 shrink-0 text-sm font-medium text-slate-700">{t("tableCellPadding")}</label>
        <input
          type="range"
          min="0"
          max="24"
          value={cellPadding}
          onChange={(e) => onChange({ cellPadding: Number(e.target.value) })}
          className="min-w-32 max-w-xs flex-1 cursor-pointer accent-blue-700"
        />
        <span className="w-10 text-sm text-slate-600">{cellPadding}px</span>
      </div>

      {/* Outer Border Toggle */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="w-32 shrink-0 text-sm font-medium text-slate-700">{t("tableOuterBorder")}</label>
        <button
          type="button"
          role="switch"
          aria-checked={showOuterBorder}
          aria-label={t("tableOuterBorder")}
          onClick={() => onChange({ showOuterBorder: !showOuterBorder })}
          className={`relative h-7 w-12 rounded-full transition-colors ${
            showOuterBorder ? "bg-blue-700" : "bg-slate-400"
          }`}
        >
          <span
            className={`absolute left-1 top-1 size-5 bg-white rounded-full transition-transform ${
              showOuterBorder ? "translate-x-5" : ""
            }`}
          />
        </button>
      </div>

      {children}
    </div>
  );
}
