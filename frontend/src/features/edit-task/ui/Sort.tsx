"use client";

import { useTranslations } from "next-intl";
import { PiPlus, PiX } from "react-icons/pi";
import type { QuestionOption } from "@/entities/question";
import { Button } from "@/shared/ui/button";
import { QuestionField } from "@/shared/ui/editor";
import { byOrder, newId, newOption, patchOption, renumber } from "../lib/options";
import { inputClass } from "./OptionRow";
import { taskEditor, type TaskFormProps } from "./TaskEditor";
import style from "./Sort.module.css";

type Column = { id: string; question: string };

/** Карточка лежит в той колонке, чей id записан в её group */
function SortForm({ question, save, saveLater }: TaskFormProps) {
  const t = useTranslations("taskEditor");
  const options = question.options ?? [];
  const columns = (question.data?.columns as Column[]) ?? [];
  const cardsOf = (columnId: string) => byOrder(options.filter((o) => o.group === columnId));

  const addColumn = () => save({ data: { columns: [...columns, { id: `column-${newId()}`, question: "" }] } });

  const renameColumn = (id: string, name: string) =>
    saveLater({ data: { columns: columns.map((c) => (c.id === id ? { ...c, question: name } : c)) } });

  const removeColumn = (id: string) =>
    save({
      data: { columns: columns.filter((c) => c.id !== id) },
      options: options.filter((o) => o.group !== id),
    });

  const addCard = (columnId: string) =>
    save({ options: [...options, newOption({ group: columnId, order: cardsOf(columnId).length })] });

  const removeCard = (card: QuestionOption) => {
    const others = options.filter((o) => o.group !== card.group);
    const rest = cardsOf(card.group ?? "").filter((o) => o.id !== card.id);
    save({ options: [...others, ...renumber(rest)] });
  };

  return (
    <div className="w-full space-y-4">
      <QuestionField value={question.body} onChange={(body) => saveLater({ body })} />

      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-700">
          {t("sortColumns")}
        </span>
        <Button
          content={t("addColumn")}
          color="green"
          size="sm"
          onClick={addColumn}
        />
      </div>

      {columns.length === 0 && (
        <div className="rounded-xl border-2 border-dashed border-slate-300 px-4 py-6 text-center text-[15px] text-slate-600">
          {t("noColumns")}
        </div>
      )}

      {/* Columns grid */}
      {columns.length > 0 && (
        <div className={`grid w-full gap-4 ${style.sortGrid}`}>
          {columns.map((column) => (
            <div
              key={column.id}
              className="w-full space-y-3 rounded-xl bg-slate-50 p-3"
            >
              {/* Column header */}
              <div className="flex items-center w-full justify-between gap-2">
                <input
                  spellCheck={false}
                  type="text"
                  value={column.question}
                  onChange={(e) => renameColumn(column.id, e.target.value)}
                  placeholder={t("columnName")}
                  className={`${inputClass} font-semibold`}
                />
                <button
                  type="button"
                  onClick={() => removeColumn(column.id)}
                  className="grid size-9 shrink-0 place-items-center rounded-lg text-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                  title={t("deleteColumn")}
                >
                  <PiX className="w-4 h-4" />
                </button>
              </div>

              {/* Cards in column */}
              <div className="space-y-2">
                {cardsOf(column.id).map((card, index) => (
                  <div
                    key={card.id ?? index}
                    className="flex items-center gap-1"
                  >
                    <input
                      spellCheck={false}
                      type="text"
                      value={card.body}
                      onChange={(e) => saveLater({ options: patchOption(options, card.id, { body: e.target.value }) })}
                      placeholder={t("textPlaceholder")}
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={() => removeCard(card)}
                      className="grid size-9 shrink-0 place-items-center rounded-lg text-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                      title={t("deleteCard")}
                    >
                      <PiX className="w-3 h-3" />
                    </button>
                  </div>
                ))}

                {/* Add card button */}
                <button
                  type="button"
                  onClick={() => addCard(column.id)}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[10px] border-2 border-dashed border-slate-300 text-[15px] font-semibold text-slate-600 transition-colors hover:border-blue-700 hover:text-blue-700"
                >
                  <PiPlus className="w-4 h-4" />
                  {t("addCard")}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export const Sort = taskEditor(SortForm);
