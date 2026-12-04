"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { PiCaretLeft, PiCaretRight } from "react-icons/pi";
import type { Widget } from "@/entities/block";

const arrow =
  "absolute top-1/2 -translate-y-1/2 z-10 grid size-11 place-items-center rounded-[10px] border border-slate-300 bg-white text-xl text-slate-800 transition-colors hover:border-blue-700 hover:text-blue-700";

type SlidesProps = {
  count: number;
  current: number;
  onChange: (index: number) => void;
  renderSlide: (index: number) => ReactNode;
};

/** Виджет слайда хранится в колонке с номером слайда */
export const slideWidget = (carousel: Widget, index: number) =>
  carousel.children?.find((child) => child.column === index && child.row === 0) ?? null;

/** Лента слайдов со стрелками и точками, общая для редактора и чтения */
export function Slides({ count, current, onChange, renderSlide }: SlidesProps) {
  const t = useTranslations("viewBlock");
  const indexes = Array.from({ length: count }, (_, i) => i);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white">
      {count > 1 && (
        <>
          <button
            type="button"
            aria-label={t("prev")}
            onClick={() => onChange((current - 1 + count) % count)}
            className={`${arrow} left-2`}
          >
            <PiCaretLeft />
          </button>
          <button
            type="button"
            aria-label={t("next")}
            onClick={() => onChange((current + 1) % count)}
            className={`${arrow} right-2`}
          >
            <PiCaretRight />
          </button>
        </>
      )}

      <div className="overflow-hidden">
        <div
          className="flex transition-transform duration-300 ease-out"
          style={{ transform: `translateX(-${current * 100}%)` }}
        >
          {indexes.map((index) => (
            <div key={index} inert={index !== current} className="min-h-[200px] w-full shrink-0 px-16 py-5">
              {renderSlide(index)}
            </div>
          ))}
        </div>
      </div>

      {count > 1 && (
        <div className="flex justify-center gap-2 pb-4">
          {indexes.map((index) => (
            <button
              key={index}
              type="button"
              aria-label={t("slide", { n: index + 1 })}
              aria-current={index === current}
              onClick={() => onChange(index)}
              className={`h-2.5 rounded-full transition-all duration-300 ${
                index === current ? "w-7 bg-blue-700" : "w-2.5 bg-slate-300 hover:bg-slate-400"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
