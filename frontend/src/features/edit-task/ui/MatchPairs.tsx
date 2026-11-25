"use client";

import { useTranslations } from "next-intl";
import { PiArrowRight, PiCaretDown, PiCaretUp, PiX } from "react-icons/pi";
import { type Pair, toPairs } from "@/entities/question";
import { Button } from "@/shared/ui/button";
import { QuestionField } from "@/shared/ui/editor";
import { moveItem, newId, newOption, renumber } from "../lib/options";
import { useTaskOptions } from "../model/useTaskOptions";
import { PairCardEditor } from "./PairCardEditor";
import { taskEditor, type TaskFormProps } from "./TaskEditor";

const SIZES = [
  { mode: "small", label: "sizeSmall" },
  { mode: "medium", label: "sizeMedium" },
  { mode: "large", label: "sizeLarge" },
  { mode: "custom", label: "sizeCustom" },
];

/** Пара - это два варианта с общим match_id, левый и правый */
function MatchPairsForm(task: TaskFormProps) {
  const t = useTranslations("taskEditor");
  const { question, save, saveLater } = task;
  const actions = useTaskOptions(task);
  const pairs = toPairs(actions.options);

  const shuffle = (question.data?.shuffle as boolean) ?? true;
  const sizeMode = (question.data?.pairSizeMode as string) || "medium";
  const customHeight = (question.data?.pairHeight as number) || 200;
  // В редакторе карточка не выше 200, чтобы список пар помещался на экран
  const cardHeight = sizeMode === "small" ? 80 : sizeMode === "custom" ? Math.min(customHeight, 200) : 200;

  const savePairs = (next: Pair[]) => save({ options: renumber(next.flatMap(({ left, right }) => [left, right])) });

  const addPair = () => {
    const id = `${pairs.length}-${newId()}`;
    savePairs([
      ...pairs,
      { id, left: newOption({ match_id: id, group: "left" }), right: newOption({ match_id: id, group: "right" }) },
    ]);
  };

  const removePair = (pair: Pair) => savePairs(pairs.filter((p) => p.id !== pair.id));
  const movePair = (index: number, step: -1 | 1) => savePairs(moveItem(pairs, index, step));

  return (
    <div className="w-full space-y-4">
      <QuestionField value={question.body} onChange={(body) => saveLater({ body })} />

      {/* Settings */}
      <div className="space-y-3 rounded-xl bg-slate-50 p-4">
        <label className="flex cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={shuffle}
            onChange={(e) => save({ data: { shuffle: e.target.checked } })}
            className="size-5 cursor-pointer accent-blue-700"
          />
          <span className="text-base text-slate-800">
            {t("shuffleOptions")}
          </span>
        </label>

        <div className="space-y-2">
          <span className="block text-sm font-medium text-slate-700">
            {t("pairSize")}
          </span>
          <div className="flex flex-wrap gap-2">
            {SIZES.map(({ mode, label }) => (
              <button
                key={mode}
                type="button"
                onClick={() => save({ data: { pairSizeMode: mode } })}
                className={`h-10 rounded-[10px] border px-4 text-sm font-semibold transition-colors ${
                  sizeMode === mode
                    ? "border-blue-700 bg-blue-700 text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:border-slate-400"
                }`}
              >
                {t(label)}
              </button>
            ))}
          </div>

          {sizeMode === "custom" && (
            <div className="flex items-center gap-2 pt-2">
              <label className="text-sm text-slate-600">
                {t("height")}
              </label>
              <input
                type="number"
                min="100"
                max="1000"
                value={customHeight}
                onChange={(e) => saveLater({ data: { pairHeight: Number(e.target.value) || 200 } })}
                className="w-24 h-11 min-w-0 rounded-[10px] border border-slate-300 bg-white px-3.5 text-base outline-none transition-[border-color,box-shadow] placeholder:text-slate-500 focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20"
              />
              <span className="text-sm text-slate-500">px</span>
            </div>
          )}
        </div>
      </div>

      {/* Pairs list — visual preview cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-700">
            {t("pairsLabel")}
          </span>
          <Button content={t("addPair")} color="green" size="sm" onClick={addPair} />
        </div>

        {pairs.length === 0 && (
          <div className="rounded-xl border-2 border-dashed border-slate-300 px-4 py-6 text-center text-[15px] text-slate-600">
            {t("noPairs")}
          </div>
        )}

        {pairs.map((pair, index) => (
          <div
            key={pair.id}
            className="overflow-hidden rounded-xl border border-slate-200 bg-white"
          >
            {/* Pair toolbar */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 py-1 pl-4 pr-1.5">
              <span className="text-sm font-medium text-slate-600">
                {t("pairNumber", { number: index + 1 })}
              </span>
              <div className="flex gap-0.5">
                <button
                  type="button"
                  onClick={() => movePair(index, -1)}
                  disabled={index === 0}
                  className="grid size-9 shrink-0 place-items-center rounded-lg text-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30"
                  title={t("movePairUp")}
                >
                  <PiCaretUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => movePair(index, 1)}
                  disabled={index === pairs.length - 1}
                  className="grid size-9 shrink-0 place-items-center rounded-lg text-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30"
                  title={t("movePairDown")}
                >
                  <PiCaretDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => removePair(pair)}
                  className="grid size-9 shrink-0 place-items-center rounded-lg text-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                  title={t("removePair")}
                >
                  <PiX className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Pair visual preview: left ↔ right */}
            <div className="grid grid-cols-[1fr_auto_1fr] gap-2 p-3 sm:gap-3">
              <PairCardEditor
                option={pair.left}
                placeholder={t("answerPlaceholder")}
                minHeight={cardHeight}
                spellCheck={false}
                actions={actions}
              />

              <div className="flex items-center justify-center">
                <PiArrowRight className="w-5 h-5 text-slate-500" />
              </div>

              <PairCardEditor
                option={pair.right}
                placeholder={t("cellPlaceholder")}
                minHeight={cardHeight}
                spellCheck={true}
                actions={actions}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export const MatchPairs = taskEditor(MatchPairsForm);
