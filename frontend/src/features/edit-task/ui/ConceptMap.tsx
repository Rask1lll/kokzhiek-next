"use client";

import { Xwrapper } from "react-xarrows";
import { useTranslations } from "next-intl";
import { PiArrowRight, PiX } from "react-icons/pi";
import { createMatrix, type MapArrow, MapArrows, type MapCell, type MapSize, readConceptMap } from "@/entities/question";
import { buttonClass } from "@/shared/ui/button";
import { QuestionField } from "@/shared/ui/editor";
import { CompactSelect } from "@/shared/ui/fields";
import { taskEditor, type TaskFormProps } from "./TaskEditor";

function Table({
  matrix,
  prefix,
  onCellChange,
}: {
  matrix: MapCell[][];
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
  arrows: MapArrow[];
  addArrow: () => void;
  editArrow: (a: MapArrow) => void;
  removeArrow: (id: string) => void;
  cells: MapCell[][];
}) {
  const t = useTranslations("taskEditor");
  const cellSelect = (arrow: MapArrow, side: "from" | "to") => (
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

const COLORS = [
  { value: "blue", label: "colorBlue" },
  { value: "red", label: "colorRed" },
  { value: "green", label: "colorGreen" },
];

function ConceptMapForm({ widgetId, question, save, saveLater }: TaskFormProps) {
  const t = useTranslations("taskEditor");
  const { size, matrix, arrows, color } = readConceptMap(question.data);

  const setText = (id: string, text: string) =>
    saveLater({
      data: {
        tableSize: size,
        Cells: matrix.map((row) => row.map((cell) => (cell.id === id ? { ...cell, text } : cell))),
      },
    });

  const setArrows = (next: MapArrow[]) => save({ data: { arrows: next, Cells: matrix, tableSize: size } });

  const addArrow = () => {
    const id = String(Math.max(-1, ...arrows.map((a) => Number(a.id) || 0)) + 1);
    setArrows([...arrows, { id, from: "", to: "" }]);
  };

  const resize = (side: "width" | "height", value: number) => {
    const next: MapSize = { ...size, [side]: Math.min(9, Math.max(2, value)) };
    save({ data: { tableSize: next, Cells: createMatrix(next, matrix) } });
  };

  return (
    <div className="w-full max-w-full space-y-4">
      <QuestionField value={question.body} onChange={(body) => saveLater({ body })} />

      <div className="flex flex-wrap items-end gap-4">
        {(["width", "height"] as const).map((side) => (
          <label key={side} className="text-sm font-medium text-slate-700">
            {t(side)}
            <input
              type="number"
              min={2}
              max={9}
              value={size[side]}
              onChange={(e) => resize(side, Number(e.target.value))}
              className="ml-2 h-10 w-20 rounded-[10px] border border-slate-300 bg-white px-3 text-base outline-none focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20"
            />
          </label>
        ))}
        <div className="flex items-center gap-2" role="group" aria-label={t("arrowColor")}>
          <span className="text-sm font-medium text-slate-700">{t("arrowColor")}</span>
          {COLORS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={color === value}
              title={t(label)}
              aria-label={t(label)}
              onClick={() => save({ data: { color: value } })}
              style={{ backgroundColor: value }}
              className={`size-8 rounded-lg ${color === value ? "ring-2 ring-blue-700 ring-offset-2" : ""}`}
            />
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl bg-slate-50 p-4">
        <Xwrapper>
          <Table prefix={`map-edit-${widgetId}-`} matrix={matrix} onCellChange={setText} />
          <MapArrows prefix={`map-edit-${widgetId}-`} arrows={arrows} color={color} />
        </Xwrapper>
      </div>

      <Arrows
        arrows={arrows}
        cells={matrix}
        addArrow={addArrow}
        editArrow={(arrow) => setArrows(arrows.map((a) => (a.id === arrow.id ? arrow : a)))}
        removeArrow={(id) => setArrows(arrows.filter((a) => a.id !== id))}
      />
    </div>
  );
}

export const ConceptMap = taskEditor(ConceptMapForm);
