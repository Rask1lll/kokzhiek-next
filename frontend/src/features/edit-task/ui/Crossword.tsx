"use client";

import { useTranslations } from "next-intl";
import { PiPlus, PiWarningCircle, PiX } from "react-icons/pi";
import { Button } from "@/shared/ui/button";
import { QuestionField } from "@/shared/ui/editor";
import { newId } from "../lib/options";
import { taskEditor, type TaskFormProps } from "./TaskEditor";

type Row = {
  id: string;
  question: string;
  answer: string;
  /** На каком месте в ответе стоит буква ключевого слова */
  keyLetterIndex: number;
};

const withKeyLetter = (row: Row, letter = ""): Row => ({
  ...row,
  keyLetterIndex: Math.max(0, row.answer.toUpperCase().indexOf(letter.toUpperCase())),
});

/** Ключевое слово читается сверху вниз: в каждом ответе должна быть его буква */
function CrosswordForm({ question, save, saveLater }: TaskFormProps) {
  const t = useTranslations("taskEditor");
  const keyword = (question.data?.keyword as string) || "";
  const rows = (question.data?.questions as Row[]) ?? [];
  const maxKeyLetterIndex = Math.max(0, ...rows.map((row) => row.keyLetterIndex));

  const errors: string[] = [];
  if (!keyword.trim()) errors.push(t("enterKeyword"));
  else {
    if (rows.length !== keyword.length) {
      errors.push(`${t("needQuestions", { count: keyword.length })} "${keyword}" (${rows.length})`);
    }
    rows.slice(0, keyword.length).forEach((row, index) => {
      const number = t("questionNumber", { number: index + 1 });
      const letter = keyword[index].toUpperCase();
      if (!row.answer) errors.push(`${number}: ${t("questionEnterAnswer")}`);
      else if (!row.answer.toUpperCase().includes(letter)) {
        errors.push(`${number}: ${t("questionNoLetter", { answer: row.answer, letter })}`);
      }
    });
  }

  const setKeyword = (next: string) =>
    saveLater({ data: { keyword: next, questions: rows.map((row, i) => (next[i] ? withKeyLetter(row, next[i]) : row)) } });

  const addRow = () =>
    save({ data: { questions: [...rows, { id: newId(), question: "", answer: "", keyLetterIndex: 0 }] } });

  const updateRow = (id: string, changes: Partial<Row>) =>
    saveLater({
      data: {
        questions: rows.map((row, i) => (row.id === id ? withKeyLetter({ ...row, ...changes }, keyword[i]) : row)),
      },
    });

  return (
    <div className="w-full space-y-4">
      <QuestionField value={question.body} onChange={(body) => saveLater({ body })} />
      {/* Error display */}
      {errors.length > 0 && keyword && (
        <div className="rounded-xl bg-sun/25 px-4 py-3">
          <div className="flex items-start gap-2.5 text-ink">
            <PiWarningCircle className="w-5 h-5 mt-0.5 shrink-0" />
            <div className="space-y-1">
              {errors.map((error, i) => (
                <p key={i} className="text-base md:text-lg lg:text-xl">
                  {error}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Keyword input */}
      <div className="space-y-2">
        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            {t("keywordLabel")}
          </span>
          <input
            spellCheck={false}
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value.toUpperCase())}
            placeholder={t("keywordPlaceholder")}
            className="mt-1.5 w-full font-bold uppercase tracking-widest h-11 min-w-0 rounded-[10px] border border-slate-300 bg-white px-3.5 text-base outline-none transition-[border-color,box-shadow] placeholder:text-slate-500 focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20"
          />
        </label>
        {keyword && (
          <p className="text-sm text-slate-600">
            {t("needQuestions", { count: keyword.length })}
          </p>
        )}
      </div>

      {/* Questions list */}
      {keyword && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700">{t("questionsLabel")}</span>
            {rows.length < keyword.length && (
              <Button
                content={t("addQuestion")}
                color="green"
                size="sm"
                onClick={addRow}
              />
            )}
          </div>

          {rows.map((q, index) => {
            const requiredLetter = keyword[index] || "";
            const hasLetter = (q.answer || "")
              .toUpperCase()
              .includes(requiredLetter.toUpperCase());

            return (
              <div
                key={q.id}
                className={`p-3 rounded-xl border ${
                  q.answer && !hasLetter
                    ? "bg-sun/20 border-sun"
                    : "bg-white border-slate-200"
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-ice font-bold text-blue-800">
                    {requiredLetter}
                  </span>
                  <span className="text-[15px] text-slate-600">
                    {t("questionNumber", { number: index + 1 })}, {t("answerMustContain")} &quot;
                    {requiredLetter}&quot;
                  </span>
                  <button
                    type="button"
                    onClick={() => save({ data: { questions: rows.filter((row) => row.id !== q.id) } })}
                    className="ml-auto grid size-9 shrink-0 place-items-center rounded-lg text-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                  >
                    <PiX className="w-4 h-4" />
                  </button>
                </div>

                <input
                  spellCheck={false}
                  type="text"
                  value={q.question}
                  onChange={(e) =>
                    updateRow(q.id, { question: e.target.value })
                  }
                  onBlur={(e) =>
                    updateRow(q.id, { question: e.target.value.trim() })
                  }
                  placeholder={t("enterQuestion")}
                  className="mb-2 w-full h-11 min-w-0 rounded-[10px] border border-slate-300 bg-white px-3.5 text-base outline-none transition-[border-color,box-shadow] placeholder:text-slate-500 focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20"
                />

                <input
                  spellCheck={false}
                  type="text"
                  value={q.answer || ""}
                  onChange={(e) =>
                    updateRow(q.id, {
                      answer: e.target.value.toUpperCase(),
                    })
                  }
                  placeholder={t("answerLabel")}
                  className={`h-11 w-full rounded-[10px] border bg-white px-3.5 text-base font-semibold uppercase tracking-wider outline-none focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20 ${
                    q.answer && !hasLetter
                      ? "border-ink"
                      : "border-slate-300"
                  }`}
                />
              </div>
            );
          })}

          {rows.length < keyword.length && (
            <button
              onClick={addRow}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 text-[15px] font-semibold text-slate-600 transition-colors hover:border-blue-700 hover:text-blue-700"
            >
              <PiPlus className="w-4 h-4" />
              {t("addQuestionCount", { current: rows.length, total: keyword.length })}
            </button>
          )}
        </div>
      )}

      {/* Crossword preview */}
      {errors.length === 0 && rows.length > 0 && (
        <div className="rounded-xl bg-slate-50 p-4">
          <span className="mb-3 block text-sm font-medium text-slate-700">
            {t("crosswordPreview")}
          </span>

          <div className="overflow-x-auto">
            {rows.map((q, rowIndex) => {
              const offset = maxKeyLetterIndex - q.keyLetterIndex;
              const letters = (q.answer || "").toUpperCase().split("");

              return (
                <div key={q.id} className="flex items-center gap-0.5 mb-0.5">
                  {/* Row number */}
                  <span className="w-6 text-sm md:text-base lg:text-lg text-slate-500 text-right mr-2">
                    {rowIndex + 1}.
                  </span>

                  {/* Empty cells for offset */}
                  {Array.from({ length: offset }).map((_, i) => (
                    <div key={`empty-${i}`} className="size-9" />
                  ))}

                  {/* Letter cells */}
                  {letters.map((letter, letterIndex) => (
                    <div
                      key={letterIndex}
                      className={`grid size-9 place-items-center rounded-lg border text-lg font-bold ${
                        letterIndex === q.keyLetterIndex
                          ? "border-sun bg-sun text-ink"
                          : "bg-white text-slate-700 border-slate-300"
                      }`}
                    >
                      {letter}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>

          <div className="mt-3 text-base font-semibold text-blue-700">
            {t("keywordResult")} {keyword}
          </div>
        </div>
      )}
    </div>
  );
}

export const Crossword = taskEditor(CrosswordForm);
