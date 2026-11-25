"use client";

import { useTranslations } from "next-intl";
import { splitTemplate } from "@/entities/question";
import { Button } from "@/shared/ui/button";
import { QuestionField } from "@/shared/ui/editor";
import { newOption, patchOption } from "../lib/options";
import { taskEditor, type TaskFormProps } from "./TaskEditor";

/** В тексте стоят метки {{blank1}}, ответ на каждую лежит в варианте с тем же match_id */
function FillBlankForm({ question, save, saveLater }: TaskFormProps) {
  const t = useTranslations("taskEditor");
  const options = question.options ?? [];

  const insertBlank = () => {
    const blanks = (question.data?.blanks as string[]) ?? [];
    const id = `blank${blanks.length + 1}`;
    save({
      body: `${question.body}{{${id}}}`,
      data: { blanks: [...blanks, id] },
      options: [...options, newOption({ is_correct: true, match_id: id, order: options.length })],
    });
  };

  return (
    <div className="w-full space-y-4">
      <QuestionField
        value={(question.data?.question as string) || ""}
        onChange={(text) => saveLater({ data: { question: text } })}
      />

      {/* Text editor */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-700">
            {t("taskLabel")}
          </span>
          <Button
            content={t("insertBlank")}
            color="blue"
            size="sm"
            onClick={insertBlank}
          />
        </div>

        <textarea
          spellCheck={true}
          value={question.body}
          onChange={(e) => saveLater({ body: e.target.value })}
          placeholder={t("insertBlankPlaceholder")}
          className="min-h-24 w-full rounded-[10px] border border-slate-300 bg-white px-3.5 py-3 text-base leading-relaxed outline-none transition-[border-color,box-shadow] placeholder:text-slate-500 focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20 resize-y"
        />
      </div>

      {/* Preview with inputs */}
      {question.body && (
        <div className="rounded-xl bg-slate-50 p-4">
          <span className="mb-3 block text-sm font-medium text-slate-700">
            {t("fillCorrectAnswers")}
          </span>
          <div className="whitespace-pre-wrap text-lg leading-loose text-slate-900">
            {splitTemplate(question.body).map(({ text, key }, index) => {
              const option = key && options.find((o) => o.match_id === key);
              if (!option) return <span key={index}>{text}</span>;
              return (
                <input
                  key={index}
                  spellCheck
                  type="text"
                  value={option.body}
                  onChange={(e) => saveLater({ options: patchOption(options, option.id, { body: e.target.value }) })}
                  placeholder={t("answerPlaceholderShort")}
                  className="mx-1 inline-block h-10 w-28 rounded-t-lg border-b-2 border-blue-700 bg-ice/60 px-2 text-center text-lg font-semibold text-blue-800 outline-none focus:bg-ice"
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export const FillBlank = taskEditor(FillBlankForm);
