"use client";

import { useState, useMemo } from "react";
import { useQuestions } from "@/app/hooks/useQuestions";
import { useAttempt } from "@/app/hooks/useAttempt";
import TaskViewWrapper from "./TaskViewWrapper";
import { useTranslations } from "next-intl";
import TaskFooter from "./TaskFooter";
import { PiX } from "react-icons/pi";
import { buttonClass } from "@/app/components/ui/button";

type SearchWordViewProps = {
  widgetId: number;
};

type GridData = {
  size: number;
  Cells: Cell[];
};

type Cell = {
  id: string;
  symbol: string;
};

type answer = {
  id: string;
  answer: string;
};

export default function SearchWordView({ widgetId }: SearchWordViewProps) {
  const t = useTranslations("taskView");
  const { questions } = useQuestions(widgetId);
  const { loading, error, submit } = useAttempt(widgetId);
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [answers, setAnswers] = useState<answer[]>([]);
  const [result, setResult] = useState<{
    is_correct: boolean;
    points_earned: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const questionsArray = questions;
  const currentQuestion = questionsArray.length > 0 ? questionsArray[0] : null;
  const data = currentQuestion?.data as GridData | undefined;

  const gridData = useMemo<GridData>(() => {
    if (!data) {
      return { size: 3, Cells: [] };
    }

    if (typeof data.size === "number" && Array.isArray(data.Cells)) {
      return {
        size: data.size,
        Cells: data.Cells,
      };
    }

    return { size: 3, Cells: [] };
  }, [data]);

  // Определить направление между двумя ячейками
  const getDirection = (
    index1: number,
    index2: number,
    size: number,
  ): "horizontal" | "vertical" | "diagonal" | null => {
    const row1 = Math.floor(index1 / size);
    const col1 = index1 % size;
    const row2 = Math.floor(index2 / size);
    const col2 = index2 % size;

    const rowDiff = row2 - row1;
    const colDiff = col2 - col1;

    // Горизонтальное направление (только по столбцам)
    if (rowDiff === 0 && Math.abs(colDiff) === 1) {
      return "horizontal";
    }
    // Вертикальное направление (только по строкам)
    if (colDiff === 0 && Math.abs(rowDiff) === 1) {
      return "vertical";
    }
    // Диагональное направление
    if (Math.abs(rowDiff) === 1 && Math.abs(colDiff) === 1) {
      return "diagonal";
    }

    return null;
  };

  // Проверка, соответствует ли новая ячейка текущему направлению
  const isValidNextCell = (
    selectedIndices: number[],
    newIndex: number,
    size: number,
  ): boolean => {
    if (selectedIndices.length === 0) {
      return true; // Первая ячейка - всегда валидна
    }

    if (selectedIndices.length === 1) {
      // Вторая ячейка - определяем направление
      const direction = getDirection(selectedIndices[0], newIndex, size);
      return direction !== null;
    }

    // Для третьей и последующих ячеек - проверяем, что направление сохраняется
    const lastIndex = selectedIndices[selectedIndices.length - 1];
    const newDirection = getDirection(lastIndex, newIndex, size);

    if (!newDirection) return false;

    // Определяем направление между первой и второй ячейкой
    const initialDirection = getDirection(
      selectedIndices[0],
      selectedIndices[1],
      size,
    );

    // Новое направление должно совпадать с начальным
    return newDirection === initialDirection;
  };

  // Обработка клика по ячейке
  const handleCellClick = (index: number) => {
    setSelectedIndices((prev) => {
      // Если ячейка уже выбрана, удаляем её и все последующие
      const existingIndex = prev.indexOf(index);
      if (existingIndex !== -1) {
        return prev.slice(0, existingIndex + 1);
      }

      // Проверяем, валидна ли новая ячейка для текущего направления
      if (isValidNextCell(prev, index, gridData.size)) {
        return [...prev, index];
      }

      // Если не валидна, начинаем новую последовательность
      return [index];
    });
  };

  // Получить текущее слово из выбранных букв
  const getCurrentWord = (): string => {
    return selectedIndices
      .map((index) => gridData.Cells[index]?.symbol || "")
      .join("")
      .toUpperCase();
  };

  // Добавить найденное слово в ответы
  const addFoundWord = () => {
    const word = getCurrentWord();
    if (word.length > 0) {
      setAnswers((prev) => [
        ...prev,
        { id: String(Math.max(-1, ...prev.map((el) => Number(el.id))) + 1), answer: word },
      ]);
      setSelectedIndices([]);
      setResult(null);
    }
  };

  // Очистить выбранные ячейки
  const clearSelection = () => {
    setSelectedIndices([]);
  };

  if (!currentQuestion || gridData.Cells.length === 0) {
    return null;
  }

  function deleteAnswer(id: string) {
    setAnswers((prev) => prev.filter((el) => el.id !== id));
    setResult(null);
  }

  return (
    <TaskViewWrapper widgetId={widgetId}>
      <div
        className="grid w-full gap-1 sm:gap-1.5"
        style={{ gridTemplateColumns: `repeat(${gridData.size}, minmax(0, 1fr))`, maxWidth: gridData.size * 64 }}
      >
        {gridData.Cells.map((el, i) => {
          const isSelected = selectedIndices.includes(i);
          const isLastSelected = selectedIndices[selectedIndices.length - 1] === i;

          return (
            <button
              key={i}
              type="button"
              aria-pressed={isSelected}
              onClick={() => handleCellClick(i)}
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

      {selectedIndices.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl bg-ice/60 p-3 pl-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-slate-600">{t("picked")}</p>
            <p className="text-2xl font-bold uppercase tracking-wide text-blue-800 wrap-anywhere">{getCurrentWord()}</p>
          </div>
          <button type="button" onClick={clearSelection} className={buttonClass("ghost")}>
            {t("clear")}
          </button>
          <button type="button" onClick={addFoundWord} className={buttonClass("secondary", "md", "!border-blue-700 !text-blue-700")}>
            {t("addWord")}
          </button>
        </div>
      )}

      <p className="mt-6 text-base font-semibold">{t("found")}</p>
      {answers.length === 0 ? (
        <p className="mt-1 text-base text-slate-600">{t("foundEmpty")}</p>
      ) : (
        <ul className="mt-3 flex flex-wrap gap-2">
          {answers.map((el) => (
            <li key={el.id} className="flex items-center gap-1 rounded-[10px] bg-ice py-1 pl-4 pr-1 text-lg font-semibold uppercase text-blue-800">
              {el.answer}
              <button
                type="button"
                onClick={() => deleteAnswer(el.id)}
                aria-label={t("removeWord", { word: el.answer })}
                className="grid size-9 place-items-center rounded-lg text-slate-600 hover:bg-white hover:text-ink"
              >
                <PiX className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <TaskFooter
        result={result}
        error={error}
        busy={submitting || loading}
        disabled={answers.length === 0}
        onSubmit={async () => {
              if (answers.length === 0 || !currentQuestion?.id) {
                return;
              }

              setSubmitting(true);
              // Извлекаем массив найденных слов
              const found = answers.map((a) => a.answer);
              const answer = { found };

              const response = await submit(currentQuestion.id, answer);

              if (response) {
                setResult(response);
              }

              setSubmitting(false);
            }}
      />
    </TaskViewWrapper>
  );
}
