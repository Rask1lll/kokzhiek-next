"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { PiX } from "react-icons/pi";
import { buttonClass } from "@/shared/ui/button";
import { canExtend } from "../lib/wordSearch";
import { TaskFooter } from "./TaskFooter";
import { taskView, type TaskViewProps } from "./TaskView";

type Cell = { id: string; symbol: string };

function SearchWord({ question, attempt }: TaskViewProps) {
  const t = useTranslations("taskView");
  const [selected, setSelected] = useState<number[]>([]);
  const [words, setWords] = useState<string[]>([]);

  const size = (question.data?.size as number) || 3;
  const cells = (question.data?.Cells as Cell[]) ?? [];
  const currentWord = selected.map((index) => cells[index]?.symbol || "").join("").toUpperCase();

  const clickCell = (index: number) =>
    setSelected((prev) => {
      const position = prev.indexOf(index);
      // Нажали на уже выбранную: всё после неё снимаем
      if (position !== -1) return prev.slice(0, position + 1);
      return canExtend(prev, index, size) ? [...prev, index] : [index];
    });

  const addWord = () => {
    if (!currentWord) return;
    setWords((prev) => [...prev, currentWord]);
    setSelected([]);
    attempt.reset();
  };

  const removeWord = (index: number) => {
    setWords((prev) => prev.filter((_, i) => i !== index));
    attempt.reset();
  };

  return (
    <>
      <div
        className="grid w-full gap-1 sm:gap-1.5"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`, maxWidth: size * 64 }}
      >
        {cells.map((el, i) => {
          const isSelected = selected.includes(i);
          const isLastSelected = selected[selected.length - 1] === i;

          return (
            <button
              key={i}
              type="button"
              aria-pressed={isSelected}
              onClick={() => clickCell(i)}
              className={`grid aspect-square select-none place-items-center rounded-[10px] text-lg font-bold uppercase transition-colors sm:text-2xl ${
                isLastSelected
                  ? "bg-blue-700 text-white"
                  : isSelected
                    ? "bg-sky text-ink"
                    : "bg-slate-100 text-slate-900 hover:bg-ice"
              }`}
            >
              {el.symbol}
            </button>
          );
        })}
      </div>

      {selected.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl bg-ice/60 p-3 pl-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-slate-600">{t("picked")}</p>
            <p className="text-2xl font-bold uppercase tracking-wide text-blue-800 wrap-anywhere">{currentWord}</p>
          </div>
          <button type="button" onClick={() => setSelected([])} className={buttonClass("ghost")}>
            {t("clear")}
          </button>
          <button type="button" onClick={addWord} className={buttonClass("secondary", "md", "!border-blue-700 !text-blue-700")}>
            {t("addWord")}
          </button>
        </div>
      )}

      <p className="mt-6 text-base font-semibold">{t("found")}</p>
      {words.length === 0 ? (
        <p className="mt-1 text-base text-slate-600">{t("foundEmpty")}</p>
      ) : (
        <ul className="mt-3 flex flex-wrap gap-2">
          {words.map((word, i) => (
            <li key={i} className="flex items-center gap-1 rounded-[10px] bg-ice py-1 pl-4 pr-1 text-lg font-semibold uppercase text-blue-800">
              {word}
              <button
                type="button"
                onClick={() => removeWord(i)}
                aria-label={t("removeWord", { word })}
                className="grid size-9 place-items-center rounded-lg text-slate-600 hover:bg-white hover:text-ink"
              >
                <PiX className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <TaskFooter attempt={attempt} disabled={words.length === 0} onSubmit={() => attempt.send({ found: words })} />
    </>
  );
}

export const SearchWordView = taskView(SearchWord, {
  isEmpty: (question) => !(question.data?.Cells as Cell[] | undefined)?.length,
});
