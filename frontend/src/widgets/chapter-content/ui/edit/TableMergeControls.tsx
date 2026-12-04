"use client";

import { useTranslations } from "next-intl";

type TableMergeControlsProps = {
  active: boolean;
  onToggle: () => void;
  /** Нет, если выделенное нельзя объединить */
  onMerge?: () => void;
  /** Нет, если выделена не одна объединённая ячейка */
  onSplit?: () => void;
};

export function TableMergeControls({ active, onToggle, onMerge, onSplit }: TableMergeControlsProps) {
  const t = useTranslations("blockEditor");

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-200 pt-4">
      <label className="w-32 shrink-0 text-sm font-medium text-slate-700">{t("mergeSplitCells")}</label>
      <div className="flex flex-wrap gap-2">
        <button
          onClick={onToggle}
          className={`inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-3 text-sm font-semibold transition-colors ${
            active
              ? "border-blue-700 bg-blue-700 text-white"
              : "border-slate-300 bg-white text-slate-700 hover:border-blue-700"
          }`}
        >
          {active ? t("selectingCells") : t("cellSelection")}
        </button>
        {onMerge && (
          <button
            onClick={onMerge}
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-slate-300 bg-white px-3 text-sm font-semibold text-blue-700 transition-colors hover:border-slate-400"
          >
            {t("mergeCells")}
          </button>
        )}
        {onSplit && (
          <button
            onClick={onSplit}
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-slate-300 bg-white px-3 text-sm font-semibold text-blue-700 transition-colors hover:border-slate-400"
          >
            {t("splitCells")}
          </button>
        )}
      </div>
    </div>
  );
}
