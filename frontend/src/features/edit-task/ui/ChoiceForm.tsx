"use client";

import { useTranslations } from "next-intl";
import type { QuestionOption } from "@/entities/question";
import { Button } from "@/shared/ui/button";
import { QuestionField } from "@/shared/ui/editor";
import { useTaskOptions } from "../model/useTaskOptions";
import { OptionRow } from "./OptionRow";
import type { TaskFormProps } from "./TaskEditor";

/** Выбор ответа: один правильный (кружки) или несколько (галочки) */
export function ChoiceForm({ multiple, ...task }: TaskFormProps & { multiple: boolean }) {
  const t = useTranslations("taskEditor");
  const { question, save, saveLater } = task;
  const actions = useTaskOptions(task);

  const toggleCorrect = (chosen: QuestionOption) =>
    save({
      options: actions.options.map((option) => {
        if (option.id === chosen.id) return { ...option, is_correct: !option.is_correct };
        return multiple ? option : { ...option, is_correct: false };
      }),
    });

  return (
    <div className="w-full space-y-4">
      <QuestionField value={question.body} onChange={(body) => saveLater({ body })} />

      <div className="space-y-2">
        <span className="flex items-center justify-between gap-3 text-sm font-medium text-slate-700">
          {t("answerOptions")}
          <Button content={t("addOption")} color="green" onClick={() => actions.add()} />
        </span>

        {actions.options.map((option, index) => (
          <OptionRow
            key={option.id ?? index}
            option={option}
            index={index}
            actions={actions}
            placeholder={t("optionPlaceholder", { number: index + 1 })}
            removeTitle={t("removeOption")}
          >
            <label className="flex items-center cursor-pointer">
              <input
                type={multiple ? "checkbox" : "radio"}
                checked={option.is_correct}
                onChange={() => toggleCorrect(option)}
                className="mx-1.5 size-5 cursor-pointer accent-blue-700"
              />
            </label>
          </OptionRow>
        ))}
      </div>
    </div>
  );
}
