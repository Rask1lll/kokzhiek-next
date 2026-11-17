"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { TaskFooter } from "./TaskFooter";
import { taskView, type TaskViewProps } from "./TaskView";

type Row = { id: string; question: string; answer: string; keyLetterIndex: number };

/** Ответы сдвинуты так, чтобы буквы ключевого слова стояли в одном столбце */
function Crossword({ question, attempt }: TaskViewProps) {
  const t = useTranslations("taskView");
  const gridRef = useRef<HTMLDivElement>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const rows = (question.data?.questions as Row[]) ?? [];
  const maxKeyLetterIndex = Math.max(0, ...rows.map((row) => row.keyLetterIndex));

  /** Возвращает false, если такой клетки нет */
  const focusCell = (rowId: string | undefined, index: number) => {
    const cell = gridRef.current?.querySelector<HTMLInputElement>(`[data-cell="${CSS.escape(`${rowId}-${index}`)}"]`);
    cell?.focus();
    return !!cell;
  };

  return (
    <div className="space-y-4">
        <div ref={gridRef} className="max-w-full overflow-x-auto pb-2">
          {rows.map((q, rowIndex) => {
            const userAnswer = answers[q.id] || "";
            const offset = maxKeyLetterIndex - q.keyLetterIndex;
            const answerLength = q.answer ? q.answer.length : 0;

            return (
              <div key={q.id} className="mb-1 flex w-max items-center gap-1">
                <span className="mr-2 w-6 text-right text-base font-semibold text-slate-500">
                  {rowIndex + 1}.
                </span>

                {Array.from({ length: offset }).map((_, i) => (
                  <div
                    key={`empty-${i}`}
                    className="size-9 sm:size-11"
                  />
                ))}

                {Array.from({ length: answerLength }).map((_, letterIndex) => {
                  const isKeyLetter = letterIndex === q.keyLetterIndex;
                  const letter = userAnswer[letterIndex] || "";

                  return (
                    <input
                      spellCheck
                      key={letterIndex}
                      data-cell={`${q.id}-${letterIndex}`}
                      type="text"
                      aria-label={t("cell", { row: rowIndex + 1, n: letterIndex + 1 })}
                      maxLength={1}
                      value={letter}
                      onChange={(e) => {
                        const chars = userAnswer.padEnd(answerLength, " ").split("");
                        chars[letterIndex] = e.target.value.toUpperCase();
                        setAnswers((prev) => ({ ...prev, [q.id]: chars.join("").trimEnd() }));
                        attempt.reset();
                        if (e.target.value && !focusCell(q.id, letterIndex + 1)) focusCell(rows[rowIndex + 1]?.id, 0);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "ArrowRight") focusCell(q.id, letterIndex + 1);
                        if (e.key === "ArrowLeft" || (e.key === "Backspace" && !letter)) focusCell(q.id, letterIndex - 1);
                      }}
                      className={`size-9 rounded-lg border-2 text-center text-lg font-bold uppercase outline-none transition-colors focus:border-blue-700 focus:ring-3 focus:ring-blue-700/25 sm:size-11 sm:text-xl ${
                        isKeyLetter
                          ? "border-sun bg-sun/30 text-ink"
                          : "border-slate-300 bg-white text-slate-900"
                      }`}
                    />
                  );
                })}
              </div>
            );
          })}
        </div>

        <div className="space-y-2">
          {rows.map((q, index) => (
            <div
              key={q.id}
              className="text-lg leading-snug text-slate-900"
            >
              <span className="mr-1 font-semibold text-blue-700">{index + 1}.</span> {q.question}
            </div>
          ))}
        </div>

      <TaskFooter attempt={attempt} disabled={Object.keys(answers).length === 0} onSubmit={() => attempt.send({ answers })} />
    </div>
  );
}

export const CrosswordView = taskView(Crossword, {
  isEmpty: (question) => !(question.data?.questions as Row[] | undefined)?.length,
});
