"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { splitTemplate } from "@/entities/question";
import { TaskFooter } from "./TaskFooter";
import { taskView } from "./TaskView";

export const DropDownView = taskView(
  function DropDown({ question, options, attempt }) {
    const t = useTranslations("taskView");
    const [answers, setAnswers] = useState<Record<string, number>>({});
    const dropdownIds = ((question.data?.dropdowns as { id: string }[]) ?? []).map((dropdown) => dropdown.id);

    const select = (id: string, index: number) => {
      setAnswers((prev) => ({ ...prev, [id]: index }));
      attempt.reset();
    };

    return (
      <>
        <div className="text-lg sm:text-xl text-slate-900 leading-[2.4]">
          {splitTemplate(question.body).map(({ text, key }, index) => {
            if (!key || !dropdownIds.includes(key)) return <span key={index}>{text}</span>;
            const variants = options.filter((option) => option.match_id === key && option.body);
            return (
              <select
                key={index}
                value={answers[key] ?? ""}
                onChange={(e) => select(key, Number(e.target.value))}
                className={`mx-1 h-11 max-w-full rounded-[10px] border-2 px-3 text-lg font-medium outline-none transition-colors focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20 ${
                  answers[key] === undefined
                    ? "border-dashed border-slate-400 bg-white text-slate-600"
                    : "border-blue-700 bg-ice/60 text-blue-800"
                }`}
              >
                <option value="" disabled>
                  {t("choose")}
                </option>
                {variants.map((variant, variantIndex) => (
                  <option key={variant.id} value={variantIndex}>
                    {variant.body}
                  </option>
                ))}
              </select>
            );
          })}
        </div>
        <TaskFooter
          attempt={attempt}
          disabled={Object.keys(answers).length === 0}
          onSubmit={() => attempt.send({ answers })}
        />
      </>
    );
  },
  { ownBody: true, isEmpty: (question) => !question.body }
);
