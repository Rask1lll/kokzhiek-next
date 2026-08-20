"use client";

import { QuestionField } from "../editorUi";
import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import Xarrow, { Xwrapper } from "react-xarrows";
import { useQuestions } from "@/app/hooks/useQuestions";
import { Question } from "@/app/types/question";
import { useTranslations } from "next-intl";
import { PiArrowRight, PiX } from "react-icons/pi";
import { buttonClass } from "@/app/components/ui/button";
import { CompactSelect } from "@/app/components/ui/fields";

type ConceptMapProps = {
  widgetId: number;
};

type ConceptMap = {
  tableSize: {
    width: number;
    height: number;
  };
  arrows: Arrow[];
  Cells: Cell[][];
  color: "green" | "red" | "blue";
};
type Arrow = {
  id: string;
  from: string;
  to: string;
};
type Cell = {
  id: string;
  text: string;
};

function createMatrix(
  width: number,
  height: number,
  prevTable: Cell[][]
): Cell[][] {
  const result: Cell[][] = [];

  for (let i = 0; i < height; i++) {
    const row: Cell[] = [];

    for (let j = 0; j < width; j++) {
      const prevCell = prevTable?.[i]?.[j];

      row.push({
        id: `${i}${j}`,
        text: prevCell?.text ?? "",
      });
    }

    result.push(row);
  }

  return result;
}

function ArrowsLayer({ arrows, color, prefix }: { arrows: Arrow[]; color: string; prefix: string }) {
  return (
    <>
      {arrows
        .filter((a) => a.from && a.to)
        .map((a) => (
          <Xarrow
            key={a.id}
            start={prefix + a.from}
            end={prefix + a.to}
            path="straight"
            strokeWidth={2}
            headSize={6}
            color={color ?? "red"}
          />
        ))}
    </>
  );
}

function Table({
  matrix,
  prefix,
  onCellChange,
}: {
  matrix: Cell[][];
  /** Клетки разных карт на странице не должны иметь одинаковый id, иначе стрелки уходят в чужую */
  prefix: string;
  onCellChange: (id: string, text: string) => void;
}) {
  const t = useTranslations("taskEditor");
  return (
    <div className="flex min-w-fit flex-col gap-10 p-1">
      {matrix.map((row, i) => (
        <div key={i} className="flex justify-around gap-8">
          {row.map((el, j) => (
            <textarea
              key={el.id}
              id={prefix + el.id}
              rows={2}
              spellCheck
              value={el.text}
              aria-label={t("cellName", { row: i + 1, n: j + 1 })}
              placeholder={t("cellName", { row: i + 1, n: j + 1 })}
              className="w-40 min-w-28 resize-none rounded-xl border-2 border-sky bg-white px-3 py-2 text-center text-[15px] font-medium leading-snug outline-none placeholder:font-normal placeholder:text-slate-400 focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20"
              onChange={(e) => onCellChange(el.id, e.target.value)}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function Arrows({
  arrows,
  addArrow,
  editArrow,
  removeArrow,
  cells,
}: {
  arrows: Arrow[];
  addArrow: () => void;
  editArrow: (a: Arrow) => void;
  removeArrow: (id: string) => void;
  cells: Cell[][];
}) {
  const t = useTranslations("taskEditor");
  const cellSelect = (arrow: Arrow, side: "from" | "to") => (
    <CompactSelect
      className="min-w-0 flex-1"
      value={arrow[side]}
      aria-label={t(side === "from" ? "arrowFrom" : "arrowTo")}
      onChange={(e) => editArrow({ ...arrow, [side]: e.target.value })}
    >
      <option value="">{t("chooseCell")}</option>
      {cells.map((row, i) =>
        row.map((cell, j) => (
          <option key={cell.id} value={cell.id}>
            {cell.text.trim() || t("cellName", { row: i + 1, n: j + 1 })}
          </option>
        ))
      )}
    </CompactSelect>
  );

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-medium text-slate-700">{t("arrowsBetweenCells")}</h3>
        <button type="button" className={buttonClass("secondary", "sm", "!text-blue-700")} onClick={addArrow}>
          {t("addArrow")}
        </button>
      </div>
      {arrows.length === 0 && <p className="mt-2 text-[15px] text-slate-600">{t("noArrows")}</p>}
      <ul className="mt-3 max-w-xl space-y-2">
        {arrows.map((el) => (
          <li key={el.id} className="flex items-center gap-2">
            {cellSelect(el, "from")}
            <PiArrowRight className="size-5 shrink-0 text-slate-500" />
            {cellSelect(el, "to")}
            <button
              type="button"
              className={buttonClass("dangerGhost", "icon")}
              onClick={() => removeArrow(el.id)}
              title={t("deleteArrow")}
              aria-label={t("deleteArrow")}
            >
              <PiX />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ConceptMap({ widgetId }: ConceptMapProps) {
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
        // Clear initialization ref when question changes
        if (currentQuestion?.id && currentQuestion.id !== firstQuestion.id) {
          initializationRef.current.delete(currentQuestion.id);
        }
        setTimeout(() => {
          setCurrentQuestion(firstQuestion);
        }, 0);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions]);

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const cellDebounceTimersRef = useRef<Map<string, NodeJS.Timeout>>(new Map());
  const initializationRef = useRef<Set<number>>(new Set());

  // Cleanup timers on unmount
  useEffect(() => {
    const debounceTimer = debounceTimerRef.current;
    const cellTimers = cellDebounceTimersRef.current;

    return () => {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
      cellTimers.forEach((timer) => {
        clearTimeout(timer);
      });
      cellTimers.clear();
    };
  }, []);

  const updateQuestionBody = useCallback(
    (body: string) => {
      if (!currentQuestion?.id) return;

      setCurrentQuestion((prev) => (prev ? { ...prev, body } : prev));

      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);

      const questionId = currentQuestion.id;
      debounceTimerRef.current = setTimeout(() => {
        const trimmedBody = body.trim();
        if (trimmedBody.length === 0) return;
        update(questionId, { body: trimmedBody });
      }, 500);
    },
    [currentQuestion, update]
  );

  // Convert question data to ConceptMap structure
  const table = useMemo((): ConceptMap => {
    if (!currentQuestion?.data) {
      return {
        tableSize: { width: 2, height: 2 },
        Cells: [],
        arrows: [],
        color: "red",
      };
    }

    const data = currentQuestion.data as {
      tableSize?: { width: number; height: number };
      arrows?: Arrow[];
      Cells?: Cell[][];
      color?: "green" | "red" | "blue";
    };

    return {
      tableSize: data.tableSize || { width: 2, height: 2 },
      arrows: data.arrows || [],
      Cells: data.Cells || [],
      color: data.color || "red",
    };
  }, [currentQuestion]);

  const syncToServer = useCallback(
    (newData: Partial<ConceptMap>) => {
      if (!currentQuestion?.id) return;

      const updatedData = {
        ...table,
        ...newData,
      };

      // Update UI immediately
      setCurrentQuestion((prev) =>
        prev
          ? {
              ...prev,
              data: {
                tableSize: updatedData.tableSize,
                arrows: updatedData.arrows,
                Cells: updatedData.Cells,
                color: updatedData.color,
              },
            }
          : null
      );

      // Send to server
      update(currentQuestion.id, {
        data: {
          tableSize: updatedData.tableSize,
          arrows: updatedData.arrows,
          Cells: updatedData.Cells,
          color: updatedData.color,
        },
      });
    },
    [currentQuestion, table, update]
  );

  const handleCellChange = useCallback(
    (id: string, text: string) => {
      if (!currentQuestion?.id) return;

      const cells = table.Cells.map((row) =>
        row.map((cell) => (cell.id === id ? { ...cell, text } : cell))
      );

      // Update UI immediately
      setCurrentQuestion((prev) =>
        prev
          ? {
              ...prev,
              data: {
                ...prev.data,
                Cells: cells,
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
            ...currentQuestion.data,
            Cells: cells,
          },
        });
        cellDebounceTimersRef.current.delete(timerKey);
      }, 500);

      cellDebounceTimersRef.current.set(timerKey, timer);
    },
    [currentQuestion, table.Cells, update]
  );

  const addArrow = useCallback(() => {
    const newArrow: Arrow = {
      id: String(Math.max(-1, ...table.arrows.map((a) => Number(a.id) || 0)) + 1),
      to: "",
      from: "",
    };
    syncToServer({ arrows: [...table.arrows, newArrow] });
  }, [table.arrows, syncToServer]);

  const removeArrow = useCallback(
    (id: string) => {
      const filtered = table.arrows.filter((a) => a.id !== id);
      syncToServer({ arrows: filtered });
    },
    [table.arrows, syncToServer]
  );

  const editArrow = useCallback(
    (arrow: Arrow) => {
      const edited = table.arrows.map((el) =>
        el.id === arrow.id
          ? { id: String(arrow.id), to: arrow.to, from: arrow.from }
          : el
      );
      syncToServer({ arrows: edited });
    },
    [table.arrows, syncToServer]
  );

  const tableMatrix = useMemo(() => {
    return createMatrix(
      table.tableSize.width,
      table.tableSize.height,
      table.Cells
    );
  }, [table.tableSize.width, table.tableSize.height, table.Cells]);

  // Initialize cells if they don't exist
  useEffect(() => {
    if (!currentQuestion?.id) return;

    const questionId = currentQuestion.id;
    // Skip if already initialized for this question
    if (initializationRef.current.has(questionId)) return;

    // Check if Cells array is empty or doesn't match the table size
    const expectedCellCount = table.tableSize.width * table.tableSize.height;
    const actualCellCount = table.Cells.flat().length;

    // If cells don't exist or don't match size, create and save them
    if (actualCellCount === 0 || actualCellCount !== expectedCellCount) {
      const newCells = createMatrix(
        table.tableSize.width,
        table.tableSize.height,
        table.Cells
      );

      // Mark as initialized before updating
      initializationRef.current.add(questionId);

      // Update UI immediately
      setCurrentQuestion((prev) =>
        prev
          ? {
              ...prev,
              data: {
                ...prev.data,
                Cells: newCells,
              },
            }
          : null
      );

      // Send to server directly (don't use syncToServer to avoid circular updates)
      update(questionId, {
        data: {
          ...currentQuestion.data,
          tableSize: table.tableSize,
          arrows: table.arrows,
          Cells: newCells,
          color: table.color,
        },
      });
    } else {
      // Mark as initialized even if cells already exist
      initializationRef.current.add(questionId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestion?.id, table.tableSize.width, table.tableSize.height]);

  const handleTableSizeChange = useCallback(
    (field: "width" | "height", value: number) => {
      if (value > 9 || value < 2) value = value > 9 ? 9 : 2;

      const newSize = {
        ...table.tableSize,
        [field]: value,
      };

      const nextCells = createMatrix(
        newSize.width,
        newSize.height,
        table.Cells
      );

      syncToServer({
        tableSize: newSize,
        Cells: nextCells,
      });
    },
    [table.tableSize, table.Cells, syncToServer]
  );

  // Show loading state while loading
  if (loading) {
    return (
      <div role="status" aria-label={t("loading")} className="h-40 w-full animate-pulse rounded-xl bg-slate-200" />
    );
  }

  if (!currentQuestion) {
    return (
      <div className="rounded-xl bg-sun/25 p-4 text-[15px]">
        {t("loadError")}
      </div>
    );
  }

  return (
    <div className="w-full max-w-full space-y-4">
      <QuestionField value={currentQuestion.body || ""} onChange={updateQuestionBody} />

      <div className="flex flex-wrap items-end gap-4">
        {(["width", "height"] as const).map((side) => (
          <label key={side} className="text-sm font-medium text-slate-700">
            {t(side)}
            <input
              type="number"
              min={2}
              max={9}
              value={table.tableSize[side]}
              onChange={(e) => handleTableSizeChange(side, Number(e.target.value))}
              className="ml-2 h-10 w-20 rounded-[10px] border border-slate-300 bg-white px-3 text-base outline-none focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20"
            />
          </label>
        ))}
        <div className="flex items-center gap-2" role="group" aria-label={t("arrowColor")}>
          <span className="text-sm font-medium text-slate-700">{t("arrowColor")}</span>
          {(["blue", "red", "green"] as const).map((color) => (
            <button
              key={color}
              type="button"
              aria-pressed={table.color === color}
              title={t({ blue: "colorBlue", red: "colorRed", green: "colorGreen" }[color])}
              aria-label={t({ blue: "colorBlue", red: "colorRed", green: "colorGreen" }[color])}
              onClick={() => syncToServer({ color })}
              style={{ backgroundColor: color }}
              className={`size-8 rounded-lg ${table.color === color ? "ring-2 ring-blue-700 ring-offset-2" : ""}`}
            />
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl bg-slate-50 p-4">
        <Xwrapper>
          <Table prefix={`map-edit-${widgetId}-`} matrix={tableMatrix} onCellChange={handleCellChange} />
          <ArrowsLayer prefix={`map-edit-${widgetId}-`} arrows={table.arrows} color={table.color} />
        </Xwrapper>
      </div>

      <Arrows arrows={table.arrows} addArrow={addArrow} editArrow={editArrow} removeArrow={removeArrow} cells={tableMatrix} />
    </div>
  );
}
