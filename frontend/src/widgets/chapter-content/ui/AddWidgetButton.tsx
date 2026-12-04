"use client";

import { useTranslations } from "next-intl";
import { PiPlus } from "react-icons/pi";
import { useWidgets } from "@/entities/block";
import { useModalWindowStore } from "@/shared/lib/modal";
import { WidgetListModal } from "./WidgetListModal";

type AddWidgetButtonProps = {
  blockId: number;
  row: number;
  column: number;
  /** Под готовым содержимым кнопка тихая, без рамки */
  compact?: boolean;
  className?: string;
};

export function AddWidgetButton({ blockId, row, column, compact = false, className = "" }: AddWidgetButtonProps) {
  const t = useTranslations("editorUi");
  const { addContent, removeContent } = useModalWindowStore();
  const { create } = useWidgets();

  const handleOpen = () =>
    addContent(
      <WidgetListModal
        onSelect={async (type) => {
          removeContent();
          await create(blockId, type, {}, row, column);
        }}
      />
    );

  return (
    <button
      type="button"
      onClick={handleOpen}
      className={`flex items-center gap-2 font-semibold text-slate-600 transition-colors hover:text-blue-700 ${
        compact
          ? "h-9 self-start rounded-lg px-2.5 text-sm hover:bg-ice"
          : "h-full min-h-12 w-full justify-center rounded-xl border-2 border-dashed border-slate-300 px-3 text-[15px] hover:border-blue-700 hover:bg-ice/50"
      } ${className}`}
    >
      <PiPlus className="size-5 shrink-0" />
      {t("addWidget")}
    </button>
  );
}
