"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/shared/ui/button";
import { QuestionField } from "@/shared/ui/editor";
import { useTaskOptions } from "../model/useTaskOptions";
import { OptionRow } from "./OptionRow";
import { taskEditor, type TaskFormProps } from "./TaskEditor";

/** Автор пишет ответы в правильном порядке, ученик расставляет их сам */
function OrderForm(task: TaskFormProps) {
  const t = useTranslations("taskEditor");
  const { question, saveLater } = task;
  const actions = useTaskOptions(task);

  return (
    <div className="w-full space-y-4">
      <QuestionField value={question.body} onChange={(body) => saveLater({ body })} />

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-700">{t("correctSequence")}</span>
          <Button content={t("addAnswer")} color="green" size="sm" onClick={() => actions.add()} />
        </div>

        {actions.options.length === 0 && (
          <div className="rounded-xl border-2 border-dashed border-slate-300 px-4 py-6 text-center text-[15px] text-slate-600">
            {t("noAnswers")}
          </div>
        )}

        {actions.options.map((option, index) => (
          <OptionRow
            key={option.id ?? index}
            option={option}
            index={index}
            actions={actions}
            placeholder={t("answerNumber", { number: index + 1 })}
            removeTitle={t("deleteAnswer")}
          >
            <div className="shrink-0 w-8 h-8 flex items-center justify-center bg-ice text-blue-700 font-bold rounded">
              {index + 1}
            </div>
          </OptionRow>
        ))}
      </div>
    </div>
  );
}

export const Order = taskEditor(OrderForm);
