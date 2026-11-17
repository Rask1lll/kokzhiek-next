"use client";

import { Xwrapper } from "react-xarrows";
import { MapArrows, readConceptMap } from "@/entities/question";
import { taskView } from "./TaskView";

/** Карту понятий ученик только смотрит */
export const ConceptMapView = taskView(function ConceptMap({ widgetId, question }) {
  const { matrix, arrows, color } = readConceptMap(question.data);
  const prefix = `map-${widgetId}-`;

  return (
    <div className="w-full relative overflow-x-auto max-w-full">
      <Xwrapper>
        <div className="flex w-fit min-w-full flex-col gap-12 p-2">
          {matrix.map((row, i) => (
            <div key={i} className="flex w-full items-center justify-around gap-10">
              {row.map((cell) =>
                cell.text.trim() ? (
                  <div
                    key={cell.id}
                    id={prefix + cell.id}
                    className="relative min-w-24 max-w-60 rounded-xl border-2 border-sky bg-white px-4 py-2.5 text-center text-base font-medium leading-snug text-slate-900 wrap-anywhere sm:text-lg"
                  >
                    {cell.text}
                  </div>
                ) : (
                  <div key={cell.id} className="min-w-10 min-h-10" />
                )
              )}
            </div>
          ))}
        </div>
        <MapArrows prefix={prefix} arrows={arrows} color={color} />
      </Xwrapper>
    </div>
  );
});
