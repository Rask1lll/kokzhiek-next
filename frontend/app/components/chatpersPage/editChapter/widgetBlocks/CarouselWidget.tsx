"use client";

import { useState, useCallback, useMemo, useRef } from "react";
import { Widget, WidgetData } from "@/app/types/widget";
import { useTranslations } from "next-intl";
import { createChildWidget, deleteWidget } from "@/app/services/constructor/widgetApi";
import { useBlocksStore } from "@/app/store/blocksStore";
import WidgetListModal from "../WidgetListModal";
import { useModalWindowStore } from "@/app/store/modalWindowStore";
import LayoutPlaceholder from "../LayoutPlaceholder";
import { PiCaretLeft, PiCaretRight, PiPlus, PiTrash } from "react-icons/pi";

type CarouselWidgetProps = {
  widget: Widget;
  blockId: number;
  onUpdate: (data: WidgetData) => void;
};

export default function CarouselWidget({
  widget,
  blockId,
  onUpdate,
}: CarouselWidgetProps) {
  const t = useTranslations("blockEditor");
  const { addChildWidgetLocal, removeChildWidgetLocal } = useBlocksStore();
  const { addContent, removeContent } = useModalWindowStore();

  const tView = useTranslations("viewBlock");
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

  // Add new slide
  const handleAddSlide = useCallback(() => {
    const newSlidesCount = totalSlides + 1;
    onUpdate({
      ...widget.data,
      slides: newSlidesCount,
    });
    // Navigate to new slide
    setCurrentSlide(newSlidesCount - 1);
  }, [widget.data, totalSlides, onUpdate]);

  // Remove current slide
  const handleRemoveSlide = useCallback(async () => {
    if (totalSlides <= 1) return;

    // Delete widget in current slide if exists
    const slideWidget = getWidgetAtSlide(currentSlide);
    if (slideWidget) {
      await deleteWidget(slideWidget.id);
      removeChildWidgetLocal(widget.id, slideWidget.id);
    }

    // Shift widgets in slides after current one
    // Note: This would require a more complex reordering API call
    // For simplicity, we'll just decrease slides count

    onUpdate({
      ...widget.data,
      slides: totalSlides - 1,
    });

    // Navigate to previous slide if we're on the last one
    if (currentSlide >= totalSlides - 1) {
      setCurrentSlide(Math.max(0, totalSlides - 2));
    }
  }, [totalSlides, currentSlide, widget.id, widget.data, onUpdate, getWidgetAtSlide, removeChildWidgetLocal]);

  // Handle adding widget to current slide
  const handleAddWidgetToSlide = useCallback(() => {
    addContent(
      <WidgetListModal
        onSelect={async (widgetType) => {
          removeContent();
          const response = await createChildWidget(
            blockId,
            widget.id,
            widgetType,
            {},
            0, // row = 0
            currentSlide // column = slide index
          );
          if (response.success && response.data) {
            addChildWidgetLocal(widget.id, response.data);
          }
        }}
      />
    );
  }, [blockId, widget.id, currentSlide, addContent, removeContent, addChildWidgetLocal]);

  // Navigate to previous slide
  const handlePrevSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev > 0 ? prev - 1 : totalSlides - 1));
  }, [totalSlides]);

  // Navigate to next slide
  const handleNextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev < totalSlides - 1 ? prev + 1 : 0));
  }, [totalSlides]);

  return (
    <div className="w-full">
      {/* Controls */}
      <div className="mb-3 mr-11 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button
            onClick={handleAddSlide}
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-slate-300 bg-white px-3 text-sm font-semibold text-blue-700 transition-colors hover:border-slate-400"
          >
            <PiPlus className="w-4 h-4" />
            {t("addSlide")}
          </button>
          {totalSlides > 1 && (
            <button
              onClick={handleRemoveSlide}
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] px-3 text-sm font-semibold text-slate-600 transition-colors hover:bg-red-50 hover:text-red-700"
            >
              <PiTrash className="w-4 h-4" />
              {t("removeSlide")}
            </button>
          )}
        </div>

        {/* Slide indicator */}
        <div className="text-sm font-medium text-slate-600">
          {currentSlide + 1} / {totalSlides}
        </div>
      </div>

      {/* Carousel */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {/* Navigation buttons */}
        {totalSlides > 1 && (
          <>
            <button
              type="button"
              aria-label={tView("prev")}
              onClick={handlePrevSlide}
              className="absolute left-2 top-1/2 -translate-y-1/2 z-10 grid size-11 place-items-center rounded-[10px] border border-slate-300 bg-white text-xl text-slate-800 hover:border-blue-700 hover:text-blue-700"
            >
              <PiCaretLeft />
            </button>
            <button
              type="button"
              aria-label={tView("next")}
              onClick={handleNextSlide}
              className="absolute right-2 top-1/2 -translate-y-1/2 z-10 grid size-11 place-items-center rounded-[10px] border border-slate-300 bg-white text-xl text-slate-800 hover:border-blue-700 hover:text-blue-700"
            >
              <PiCaretRight />
            </button>
          </>
        )}

        {/* Slides container with animation */}
        <div className="overflow-hidden">
          <div
            className="flex transition-transform duration-300 ease-out"
            style={{ transform: `translateX(-${currentSlide * 100}%)` }}
          >
            {Array.from({ length: totalSlides }, (_, slideIndex) => {
              const slideWidget = getWidgetAtSlide(slideIndex);
              return (
                <div
                  key={slideIndex}
                  inert={slideIndex !== currentSlide}
                  className="min-h-[200px] w-full shrink-0 px-16 py-5"
                >
                  {slideWidget ? (
                    <LayoutPlaceholder
                      blockId={blockId}
                      row={0}
                      column={slideIndex}
                      widget={slideWidget}
                    />
                  ) : (
                    <button
                      onClick={() => {
                        setCurrentSlide(slideIndex);
                        handleAddWidgetToSlide();
                      }}
                      className="flex min-h-[160px] w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 font-semibold text-slate-600 transition-colors hover:border-blue-700 hover:bg-ice/50 hover:text-blue-700"
                    >
                      <PiPlus className="size-6" />
                      <span className="text-[15px]">{t("addWidgetToSlide")}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Dots indicator */}
        {totalSlides > 1 && (
          <div className="flex justify-center gap-2 pb-4">
            {Array.from({ length: totalSlides }, (_, i) => (
              <button
                key={i}
                type="button"
                aria-label={tView("slide", { n: i + 1 })}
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
