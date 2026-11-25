"use client";

import { useTranslations } from "next-intl";
import { PiMinus, PiPlus, PiPlusCircle, PiTrash } from "react-icons/pi";
import { QuestionField } from "@/shared/ui/editor";
import { useTaskOptions } from "../model/useTaskOptions";
import { inputClass } from "./OptionRow";
import { taskEditor, type TaskFormProps } from "./TaskEditor";

type Cell = { id: string; symbol: string };

/** Поле size на size, недостающие клетки пустые */
const fillGrid = (cells: Cell[], size: number): Cell[] =>
  Array.from({ length: size * size }, (_, i) => ({ id: String(i), symbol: cells[i]?.symbol || "" }));

function SearchWordForm(task: TaskFormProps) {
  const t = useTranslations("taskEditor");
  const { question, saveLater } = task;
  const actions = useTaskOptions(task);
  const size = (question.data?.size as number) || 3;
  const cells = fillGrid((question.data?.Cells as Cell[]) ?? [], size);

  const setSymbol = (id: string, symbol: string) =>
    saveLater({
      data: { size, Cells: cells.map((cell) => (cell.id === id ? { ...cell, symbol: symbol.toUpperCase() } : cell)) },
    });

  const resize = (next: number) => saveLater({ data: { size: next, Cells: fillGrid(cells, next) } });

  return (
    <div className="w-full space-y-4">
      <QuestionField value={question.body} onChange={(body) => saveLater({ body })} />

      {/* Grid size controls */}
      <div className="flex flex-wrap items-center gap-4">
        <label className="text-sm font-medium text-slate-700">
          {t("gridSize")}
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => resize(size - 1)}
            disabled={size <= 3}
            className="grid size-10 place-items-center rounded-[10px] border border-slate-300 bg-white text-slate-700 transition-colors hover:border-slate-400 disabled:opacity-30"
            title={t("decreaseSize")}
          >
            <PiMinus className="w-4 h-4" />
          </button>
          <div className="w-16 text-center text-lg font-semibold">
            {size}×{size}
          </div>
          <button
            type="button"
            onClick={() => resize(size + 1)}
            disabled={size >= 10}
            className="grid size-10 place-items-center rounded-[10px] border border-slate-300 bg-white text-slate-700 transition-colors hover:border-slate-400 disabled:opacity-30"
            title={t("increaseSize")}
          >
            <PiPlus className="w-4 h-4" />
          </button>
        </div>
        <span className="text-sm text-slate-600">
          {t("cellsCount", { count: size * size })}
        </span>
      </div>

      {/* Grid */}
      <div className="flex w-full justify-center overflow-x-auto rounded-xl bg-slate-50 p-4">
        <div
          className="grid w-fit justify-center gap-2"
          style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
        >
          {cells.map((cell) => (
            <div key={cell.id} className="w-fit">
              <input
                spellCheck={false}
                type="text"
                maxLength={1}
                value={cell.symbol}
                onChange={(e) => setSymbol(cell.id, e.target.value)}
                className="size-11 rounded-[10px] border border-slate-300 bg-white text-center text-xl font-bold uppercase outline-none focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Words to search */}
      <div className="w-full rounded-xl bg-slate-50 p-4">
        <div className="flex items-center justify-between mb-4">
          <label className="text-sm font-medium text-slate-700">
            {t("wordsLabel")}
          </label>
          <button
            type="button"
            onClick={() => actions.add()}
            className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-slate-300 bg-white px-3.5 text-sm font-semibold text-blue-700 hover:border-slate-400"
          >
            <PiPlusCircle className="w-4 h-4" />
            {t("addWord")}
          </button>
        </div>

        {actions.options.length === 0 ? (
          <p className="rounded-xl border-2 border-dashed border-slate-300 px-4 py-6 text-center text-[15px] text-slate-600">
            {t("noWords")}
          </p>
        ) : (
          <div className="space-y-2">
            {actions.options.map((option, index) => (
              <div
                key={option.id || index}
                className="flex items-center gap-2"
              >
                <span className="w-6 shrink-0 text-center text-[15px] font-semibold text-slate-600">
                  {index + 1}.
                </span>
                <input
                  type="text"
                  value={option.body || ""}
                  onChange={(e) => actions.setBody(option.id, e.target.value.toUpperCase().trim())}
                  placeholder={t("wordPlaceholder")}
                  className={`${inputClass} uppercase`}
                  spellCheck={false}
                />
                <button
                  type="button"
                  onClick={() => actions.remove(option.id)}
                  className="grid size-9 shrink-0 place-items-center rounded-lg text-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                  title={t("deleteWord")}
                >
                  <PiTrash className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export const SearchWord = taskEditor(SearchWordForm);
