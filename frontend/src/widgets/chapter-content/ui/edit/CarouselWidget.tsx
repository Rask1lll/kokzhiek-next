"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { PiPlus, PiTrash } from "react-icons/pi";
import { createWidget, deleteWidget, useBlocksStore, type Widget, type WidgetData } from "@/entities/block";
import { useModalWindowStore } from "@/shared/lib/modal";
import { Slides, slideWidget } from "../Slides";
import { WidgetEditor } from "../WidgetEditor";
import { WidgetListModal } from "../WidgetListModal";

type CarouselWidgetProps = {
  widget: Widget;
  blockId: number;
  onUpdate: (data: WidgetData) => void;
};

export function CarouselWidget({ widget, blockId, onUpdate }: CarouselWidgetProps) {
  const t = useTranslations("blockEditor");
  const { addChildWidgetLocal, removeChildWidgetLocal } = useBlocksStore();
  const { addContent, removeContent } = useModalWindowStore();
  const [current, setCurrent] = useState(0);
  const count = (widget.data?.slides as number) || 1;

  const addSlide = () => {
    onUpdate({ ...widget.data, slides: count + 1 });
    setCurrent(count);
  };

  const removeSlide = async () => {
    const child = slideWidget(widget, current);
    if (child) {
      const result = await deleteWidget(child.id);
      if (!result.success) return;
      removeChildWidgetLocal(widget.id, child.id);
    }
    onUpdate({ ...widget.data, slides: count - 1 });
    setCurrent(Math.min(current, count - 2));
  };

  const addWidget = (column: number) =>
    addContent(
      <WidgetListModal
        onSelect={async (type) => {
          removeContent();
          const result = await createWidget(blockId, { type, column, parent_id: widget.id });
          if (result.success) addChildWidgetLocal(widget.id, result.data);
        }}
      />
    );

  return (
    <div className="w-full">
      <div className="mb-3 mr-11 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={addSlide}
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-slate-300 bg-white px-3 text-sm font-semibold text-blue-700 transition-colors hover:border-slate-400"
          >
            <PiPlus className="w-4 h-4" />
            {t("addSlide")}
          </button>
          {count > 1 && (
            <button
              type="button"
              onClick={removeSlide}
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] px-3 text-sm font-semibold text-slate-600 transition-colors hover:bg-red-50 hover:text-red-700"
            >
              <PiTrash className="w-4 h-4" />
              {t("removeSlide")}
            </button>
          )}
        </div>
        <div className="text-sm font-medium text-slate-600">
          {current + 1} / {count}
        </div>
      </div>

      <Slides
        count={count}
        current={current}
        onChange={setCurrent}
        renderSlide={(index) => {
          const child = slideWidget(widget, index);
          if (child) return <WidgetEditor blockId={blockId} column={index} widget={child} />;
          return (
            <button
              type="button"
              onClick={() => addWidget(index)}
              className="flex min-h-[160px] w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 font-semibold text-slate-600 transition-colors hover:border-blue-700 hover:bg-ice/50 hover:text-blue-700"
            >
              <PiPlus className="size-6" />
              <span className="text-[15px]">{t("addWidgetToSlide")}</span>
            </button>
          );
        }}
      />
    </div>
  );
}
