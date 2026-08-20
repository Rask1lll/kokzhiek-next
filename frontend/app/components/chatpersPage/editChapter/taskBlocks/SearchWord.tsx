"use client";

import { QuestionField } from "../editorUi";
import { useEffect, useCallback, useRef, useState, useMemo } from "react";
import { useQuestions } from "@/app/hooks/useQuestions";
import { Question } from "@/app/types/question";
import { useTranslations } from "next-intl";
import { PiMinus, PiPlus, PiPlusCircle, PiTrash } from "react-icons/pi";

type SearchWordProps = {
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

function CreateCell(
  value: string,
  id: string,
  onChange: (id: string, s: string) => void
) {
  return (
    <input
      spellCheck={false}
      type="text"
      maxLength={1}
      value={value || ""}
      onChange={(e) => {
        onChange(id, e.target.value);
      }}
      className="size-11 rounded-[10px] border border-slate-300 bg-white text-center text-xl font-bold uppercase outline-none focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20"
      placeholder=""
    />
  );
}

function generateCells(grid: Cell[], size: number): Cell[] {
  const temp = [];
  for (let index = 0; index < size * size; index++) {
    const element = grid[index];
    if (element) {
      temp.push({ id: String(index), symbol: element.symbol || "" });
    } else {
      temp.push({ id: String(index), symbol: "" });
    }
  }
  return temp;
}

export default function SearchWord({ widgetId }: SearchWordProps) {
  const t = useTranslations("taskEditor");
  const { questions, loading, update } = useQuestions(widgetId);

  // Get first question from array
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(
    Array.isArray(questions) && questions.length > 0 ? questions[0] : null
  );

  useEffect(() => {
    if (Array.isArray(questions) && questions.length > 0) {
      const firstQuestion = questions[0];
      // Only update if question ID changed
      if (!currentQuestion || currentQuestion.id !== firstQuestion.id) {
        setTimeout(() => {
          setCurrentQuestion(firstQuestion);
        }, 0);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions]);

  const cellDebounceTimersRef = useRef<Map<string, NodeJS.Timeout>>(new Map());
  const sizeDebounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const optionDebounceTimersRef = useRef<Map<number, NodeJS.Timeout>>(
    new Map()
  );

  // Cleanup timers on unmount
  useEffect(() => {
    const debounceTimer = debounceTimerRef.current;
    const sizeTimer = sizeDebounceTimerRef.current;
    const cellTimers = cellDebounceTimersRef.current;
    const optionTimers = optionDebounceTimersRef.current;

    return () => {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
      if (sizeTimer) {
        clearTimeout(sizeTimer);
      }
      cellTimers.forEach((timer) => {
        clearTimeout(timer);
      });
      cellTimers.clear();

      optionTimers.forEach((timer) => {
        clearTimeout(timer);
      });
      optionTimers.clear();
    };
  }, []);

  const updateQuestionBody = useCallback(
    (body: string) => {
      if (!currentQuestion?.id) return;

      // Update UI immediately
      setCurrentQuestion((prev) => (prev ? { ...prev, body } : prev));

      // Clear existing timer
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      // Debounce server update
      const questionId = currentQuestion.id;
      debounceTimerRef.current = setTimeout(() => {
        if (!questionId) return;
        const trimmedBody = body.trim();
        if (trimmedBody.length === 0) return;

        update(questionId, { body: trimmedBody });
      }, 500);
    },
    [currentQuestion, update]
  );

  // Convert question data to GridData structure
  const validatedData = useMemo((): GridData => {
    if (!currentQuestion?.data) {
      return {
        size: 3,
        Cells: generateCells([], 3),
      };
    }

    const questionData = currentQuestion.data as {
      size?: number;
      Cells?: Cell[];
    };

    const size = questionData.size || 3;
    const cells = questionData.Cells || [];

    return {
      size,
      Cells: generateCells(cells, size),
    };
  }, [currentQuestion]);

  const gridType = (size: number) => {
    switch (size) {
      case 3:
        return "grid-cols-3";
      case 4:
        return "grid-cols-4";
      case 5:
        return "grid-cols-5";
      case 6:
        return "grid-cols-6";
      case 7:
        return "grid-cols-7";
      case 8:
        return "grid-cols-8";
      case 9:
        return "grid-cols-9";
      case 10:
        return "grid-cols-10";
    }
  };

  const updateInput = useCallback(
    (id: string, value: string) => {
      if (!currentQuestion?.id) return;

      const updated = validatedData.Cells.map((el) =>
        el.id === id ? { ...el, symbol: value.toUpperCase() } : el
      );

      const newData = {
        ...validatedData,
        Cells: updated,
      };

      // Update UI immediately
      setCurrentQuestion((prev) =>
        prev
          ? {
              ...prev,
              data: {
                size: newData.size,
                Cells: newData.Cells,
              },
            }
          : null
      );

      // Debounce server update
      const timerKey = `cell-${id}`;
      const existingTimer = cellDebounceTimersRef.current.get(timerKey);
      if (existingTimer) {
        clearTimeout(existingTimer);
      }

      const questionId = currentQuestion.id;
      const timer = setTimeout(() => {
        if (!questionId) {
          cellDebounceTimersRef.current.delete(timerKey);
          return;
        }

        update(questionId, {
          data: {
            size: newData.size,
            Cells: newData.Cells,
          },
        });
        cellDebounceTimersRef.current.delete(timerKey);
      }, 300);

      cellDebounceTimersRef.current.set(timerKey, timer);
    },
    [currentQuestion, validatedData, update]
  );

  const updateSize = useCallback(
    (size: number) => {
      if (!currentQuestion?.id) return;

      // Clamp size between 3 and 10
      const clampedSize = Math.max(3, Math.min(10, size));

      const newCells = generateCells(validatedData.Cells, clampedSize);
      const newData = {
        size: clampedSize,
        Cells: newCells,
      };

      // Update UI immediately
      setCurrentQuestion((prev) =>
        prev
          ? {
              ...prev,
              data: {
                size: newData.size,
                Cells: newData.Cells,
              },
            }
          : null
      );

      // Debounce server update
      if (sizeDebounceTimerRef.current) {
        clearTimeout(sizeDebounceTimerRef.current);
      }

      const questionId = currentQuestion.id;
      sizeDebounceTimerRef.current = setTimeout(() => {
        if (!questionId) return;

        update(questionId, {
          data: {
            size: newData.size,
            Cells: newData.Cells,
          },
        });
      }, 500);
    },
    [currentQuestion, validatedData.Cells, update]
  );

  const decreaseSize = useCallback(() => {
    if (validatedData.size > 3) {
      updateSize(validatedData.size - 1);
    }
  }, [validatedData.size, updateSize]);

  const increaseSize = useCallback(() => {
    if (validatedData.size < 10) {
      updateSize(validatedData.size + 1);
    }
  }, [validatedData.size, updateSize]);

  // Options management (words to search)
  const options = useMemo(
    () => currentQuestion?.options || [],
    [currentQuestion?.options]
  );

  const addWord = useCallback(async () => {
    if (!currentQuestion?.id) return;

    const newOptions = [
      ...options,
      {
        body: "",
        image_url: null,
        is_correct: false,
        match_id: null,
        group: null,
        order: options.length,
      },
    ];

    const updated = await update(currentQuestion.id, { options: newOptions });
    if (updated) {
      setCurrentQuestion(updated);
    }
  }, [currentQuestion, options, update]);

  const removeWord = useCallback(
    async (optionId: number | undefined) => {
      if (!currentQuestion?.id || !optionId) return;

      const newOptions = options.filter((opt) => opt.id !== optionId);

      // Update UI immediately
      setCurrentQuestion((prev) =>
        prev ? { ...prev, options: newOptions } : null
      );

      // Send to server
      const updated = await update(currentQuestion.id, { options: newOptions });
      if (updated) {
        setCurrentQuestion(updated);
      }
    },
    [currentQuestion, options, update]
  );

  const updateWord = useCallback(
    (optionId: number | undefined, newBody: string) => {
      if (!currentQuestion?.id || !optionId) return;

      const updatedOptions = options.map((opt) =>
        opt.id === optionId
          ? { ...opt, body: newBody.toUpperCase().trim() }
          : opt
      );

      // Update UI immediately
      setCurrentQuestion((prev) =>
        prev ? { ...prev, options: updatedOptions } : null
      );

      // Debounce server update
      const timerKey = optionId;
      const existingTimer = optionDebounceTimersRef.current.get(timerKey);
      if (existingTimer) {
        clearTimeout(existingTimer);
      }

      const questionId = currentQuestion.id;
      const timer = setTimeout(async () => {
        if (!questionId) {
          optionDebounceTimersRef.current.delete(timerKey);
          return;
        }

        await update(questionId, { options: updatedOptions });
        optionDebounceTimersRef.current.delete(timerKey);
      }, 500);

      optionDebounceTimersRef.current.set(timerKey, timer);
    },
    [currentQuestion, options, update]
  );

  // Show loading state while loading
  if (loading) {
    return (
      <div role="status" aria-label={t("loading")} className="h-40 w-full animate-pulse rounded-xl bg-slate-200" />
    );
  }

  if (!currentQuestion) {
    return (
      <div className="rounded-xl bg-sun/25 p-4 text-[15px]">{t("loadError")}</div>
    );
  }

  return (
    <div className="w-full space-y-4">
      <QuestionField value={currentQuestion.body || ""} onChange={updateQuestionBody} />

      {/* Grid size controls */}
      <div className="flex flex-wrap items-center gap-4">
        <label className="text-sm font-medium text-slate-700">
          {t("gridSize")}
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={decreaseSize}
            disabled={validatedData.size <= 3}
            className="grid size-10 place-items-center rounded-[10px] border border-slate-300 bg-white text-slate-700 transition-colors hover:border-slate-400 disabled:opacity-30"
            title={t("decreaseSize")}
          >
            <PiMinus className="w-4 h-4" />
          </button>
          <div className="w-16 text-center text-lg font-semibold">
            {validatedData.size}×{validatedData.size}
          </div>
          <button
            type="button"
            onClick={increaseSize}
            disabled={validatedData.size >= 10}
            className="grid size-10 place-items-center rounded-[10px] border border-slate-300 bg-white text-slate-700 transition-colors hover:border-slate-400 disabled:opacity-30"
            title={t("increaseSize")}
          >
            <PiPlus className="w-4 h-4" />
          </button>
        </div>
        <span className="text-sm text-slate-600">
          {t("cellsCount", { count: validatedData.size * validatedData.size })}
        </span>
      </div>

      {/* Grid */}
      <div className="flex w-full justify-center overflow-x-auto rounded-xl bg-slate-50 p-4">
        <div
          className={`grid w-fit justify-center gap-2 ${gridType(
            validatedData.size
          )}`}
        >
          {validatedData.Cells.map((el) => {
            return (
              <div key={el.id} className="w-fit">
                {CreateCell(el.symbol, el.id, updateInput)}
              </div>
            );
          })}
        </div>
      </div>

      {/* Words to search */}
      <div className="w-full rounded-xl bg-slate-50 p-4">
        <div className="flex items-center justify-between mb-4">
          <label className="text-sm font-medium text-slate-700">
            {t("wordsLabel")}
          </label>
          <button
            type="button"
            onClick={addWord}
            className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-slate-300 bg-white px-3.5 text-sm font-semibold text-blue-700 hover:border-slate-400"
          >
            <PiPlusCircle className="w-4 h-4" />
            {t("addWord")}
          </button>
        </div>

        {options.length === 0 ? (
          <p className="rounded-xl border-2 border-dashed border-slate-300 px-4 py-6 text-center text-[15px] text-slate-600">
            {t("noWords")}
          </p>
        ) : (
          <div className="space-y-2">
            {options.map((option, index) => (
              <div
                key={option.id || index}
                className="flex items-center gap-2"
              >
                <span className="w-6 shrink-0 text-center text-[15px] font-semibold text-slate-600">
                  {index + 1}.
                </span>
                <input
                  type="text"
                  value={option.body || ""}
                  onChange={(e) => updateWord(option.id, e.target.value)}
                  placeholder={t("wordPlaceholder")}
                  className="flex-1 uppercase h-11 min-w-0 rounded-[10px] border border-slate-300 bg-white px-3.5 text-base outline-none transition-[border-color,box-shadow] placeholder:text-slate-500 focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20"
                  spellCheck={false}
                />
                <button
                  type="button"
                  onClick={() => removeWord(option.id)}
                  className="grid size-9 shrink-0 place-items-center rounded-lg text-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                  title={t("deleteWord")}
                >
                  <PiTrash className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
