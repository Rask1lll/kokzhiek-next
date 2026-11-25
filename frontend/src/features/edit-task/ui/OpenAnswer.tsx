"use client";

import { useTranslations } from "next-intl";
import { QuestionField } from "@/shared/ui/editor";
import { newOption } from "../lib/options";
import { taskEditor, type TaskFormProps } from "./TaskEditor";

/** Правильный ответ необязателен, без него задание проверяет учитель */
function OpenAnswerForm({ question, save, saveLater }: TaskFormProps) {
  const t = useTranslations("taskEditor");
  const hasCorrectAnswer = question.data?.has_correct_answer === true;
  const [answer, ...rest] = question.options ?? [];

  const toggleCorrectAnswer = (checked: boolean) =>
    save({ data: { has_correct_answer: checked }, options: checked ? [newOption({ is_correct: true })] : [] });

  return (
    <div className="w-full space-y-4">
      <QuestionField value={question.body} onChange={(body) => saveLater({ body })} />

      <label className="flex items-center gap-3 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={hasCorrectAnswer}
          onChange={(e) => toggleCorrectAnswer(e.target.checked)}
          className="mx-1.5 size-5 cursor-pointer accent-blue-700"
        />
        <span className="text-base text-slate-800">{t("hasCorrectAnswer")}</span>
      </label>

      {hasCorrectAnswer && (
        <div className="space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("correctAnswerLabel")}</span>
          <textarea
            spellCheck
            value={answer?.body ?? ""}
            onChange={(e) => answer && saveLater({ options: [{ ...answer, body: e.target.value }, ...rest] })}
            placeholder={t("openAnswerPlaceholder")}
            className="min-h-28 w-full rounded-[10px] border border-slate-300 bg-white px-3.5 py-3 text-base leading-relaxed outline-none transition-[border-color,box-shadow] placeholder:text-slate-500 focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20 resize-y"
          />
        </div>
      )}
    </div>
  );
}

export const OpenAnswer = taskEditor(OpenAnswerForm);
