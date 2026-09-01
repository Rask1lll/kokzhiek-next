"use client";

import { useState, useCallback, useMemo } from "react";
import { useTranslations } from "next-intl";
import { Widget } from "@/app/types/widget";
import ViewPlaceholder from "../ViewPlaceholder";
import { PiCaretLeft, PiCaretRight } from "react-icons/pi";

type CarouselViewProps = {
  widget: Widget;
};

export default function CarouselView({ widget }: CarouselViewProps) {
  const t = useTranslations("viewBlock");
  const [currentSlide, setCurrentSlide] = useState(0);

  const carouselData = widget.data as {
    slides?: number;
  };

  const totalSlides = carouselData?.slides || 1;
  const children = widget.children || [];

  // Get widget at specific slide (column = slide index, row = 0)
  const getWidgetAtSlide = useCallback(
    (slideIndex: number): Widget | null => {
      return children.find((w) => w.column === slideIndex && w.row === 0) || null;
    },
    [children]
  );

  // Navigate to previous slide
  const handlePrevSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev > 0 ? prev - 1 : totalSlides - 1));
  }, [totalSlides]);

  // Navigate to next slide
  const handleNextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev < totalSlides - 1 ? prev + 1 : 0));
  }, [totalSlides]);

  // Memoize slides array
  const slidesArray = useMemo(
    () => Array.from({ length: totalSlides }, (_, i) => i),
    [totalSlides]
  );

  return (
    <div className="w-full">
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {/* Navigation buttons */}
        {totalSlides > 1 && (
          <>
            <button
              type="button"
              aria-label={t("prev")}
              onClick={handlePrevSlide}
              className="absolute left-2 top-1/2 -translate-y-1/2 z-10 grid size-11 place-items-center rounded-[10px] border border-slate-300 bg-white text-xl text-slate-800 transition-colors hover:border-blue-700 hover:text-blue-700"
            >
              <PiCaretLeft  />
            </button>
            <button
              type="button"
              aria-label={t("next")}
              onClick={handleNextSlide}
              className="absolute right-2 top-1/2 -translate-y-1/2 z-10 grid size-11 place-items-center rounded-[10px] border border-slate-300 bg-white text-xl text-slate-800 transition-colors hover:border-blue-700 hover:text-blue-700"
            >
              <PiCaretRight  />
            </button>
          </>
        )}

        {/* Slides container with animation */}
        <div className="overflow-hidden">
          <div
            className="flex transition-transform duration-300 ease-out"
            style={{ transform: `translateX(-${currentSlide * 100}%)` }}
          >
            {slidesArray.map((slideIndex) => {
              const slideWidget = getWidgetAtSlide(slideIndex);
              return (
                <div
                  key={slideIndex}
                  inert={slideIndex !== currentSlide}
                  className="min-h-[200px] w-full shrink-0 px-16 py-5"
                >
                  {slideWidget ? (
                    <ViewPlaceholder widget={slideWidget} />
                  ) : (
                    <div className="w-full h-full min-h-[200px] flex items-center justify-center text-slate-500">
                      {/* Empty slide */}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Dots indicator */}
        {totalSlides > 1 && (
          <div className="flex justify-center gap-2 pb-4">
            {slidesArray.map((i) => (
              <button
                key={i}
                type="button"
                aria-label={t("slide", { n: i + 1 })}
                aria-current={i === currentSlide}
                onClick={() => setCurrentSlide(i)}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  i === currentSlide
                    ? "w-7 bg-blue-700"
                    : "w-2.5 bg-slate-300 hover:bg-slate-400"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
