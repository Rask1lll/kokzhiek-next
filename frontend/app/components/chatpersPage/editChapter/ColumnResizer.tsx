"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

type ColumnResizerProps = {
  onResize: (deltaPercent: number) => void;
  onResizeEnd: () => void;
};

export default function ColumnResizer({
  onResize,
  onResizeEnd,
}: ColumnResizerProps) {
  const t = useTranslations("editorUi");
  const [isDragging, setIsDragging] = useState(false);
  const startXRef = useRef(0);
  const containerWidthRef = useRef(0);

  const handleDown = useCallback((e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
    startXRef.current = e.clientX;

    // Получаем ширину родительского контейнера для расчета процентов
    const container = (e.target as HTMLElement).closest('[data-layout-container]');
    if (container) {
      containerWidthRef.current = container.getBoundingClientRect().width;
    }
  }, []);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: PointerEvent) => {
      if (!containerWidthRef.current) return;

      const deltaX = e.clientX - startXRef.current;
      const deltaPercent = (deltaX / containerWidthRef.current) * 100;

      onResize(deltaPercent);
      startXRef.current = e.clientX;
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      onResizeEnd();
    };

    document.addEventListener("pointermove", handleMouseMove);
    document.addEventListener("pointerup", handleMouseUp);

    return () => {
      document.removeEventListener("pointermove", handleMouseMove);
      document.removeEventListener("pointerup", handleMouseUp);
    };
  }, [isDragging, onResize, onResizeEnd]);

  return (
    <div
      onPointerDown={handleDown}
      className={`
        relative z-10 w-3 shrink-0 cursor-col-resize touch-none
        group/resizer transition-colors hover:bg-ice
        ${isDragging ? "bg-ice" : "bg-transparent"}
      `}
      title={t("resizeColumn")}
    >
      {/* Визуальный индикатор при наведении */}
      <div
        className={`
          absolute inset-y-2 left-1/2 -translate-x-1/2 w-1
          rounded-full transition-opacity
          ${isDragging ? "bg-blue-700 opacity-100" : "bg-slate-300 group-hover/resizer:bg-blue-700"}
        `}
      />
    </div>
  );
}
