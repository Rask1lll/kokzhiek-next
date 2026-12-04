"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { HexColorPicker } from "react-colorful";
import { PiX } from "react-icons/pi";
import { buttonClass } from "@/shared/ui/button";
import { Dialog } from "@/shared/ui/dialog";
import { ToolbarButton } from "./ToolbarButton";

const swatch = "grid size-8 place-items-center rounded-lg border border-slate-300 hover:ring-2 hover:ring-slate-300";
const POPUP_WIDTH = 340;

type ColorMenuProps = {
  title: string;
  icon: ReactNode;
  colors: { color: string; label: string }[];
  /** Чем заменить цвет, когда его убирают */
  clear: { color: string; title: string };
  /** Что нарисовать на образце цвета */
  sample?: ReactNode;
  initialCustom: string;
  onPick: (color: string) => void;
};

/** Кнопка панели, которая красит выделенный текст: готовые цвета, сброс и свой цвет */
export function ColorMenu({ title, icon, colors, clear, sample, initialCustom, onPick }: ColorMenuProps) {
  const t = useTranslations("richText");
  const rootRef = useRef<HTMLDivElement>(null);
  const savedRange = useRef<Range | null>(null);
  const [popup, setPopup] = useState<{ top: number; left: number } | null>(null);
  const [custom, setCustom] = useState(initialCustom);
  const [pickingCustom, setPickingCustom] = useState(false);

  useEffect(() => {
    if (!popup) return;
    const closeOutside = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setPopup(null);
    };
    document.addEventListener("mousedown", closeOutside);
    return () => document.removeEventListener("mousedown", closeOutside);
  }, [popup]);

  const toggle = () => {
    if (popup) return setPopup(null);
    const selection = window.getSelection();
    savedRange.current = selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
    const rect = rootRef.current!.getBoundingClientRect();
    setPopup({ top: rect.bottom + 4, left: Math.max(8, Math.min(rect.left, window.innerWidth - POPUP_WIDTH)) });
  };

  const pick = (color: string) => {
    // Окно выбора цвета забирает выделение себе, возвращаем его в текст
    if (savedRange.current) {
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(savedRange.current);
    }
    savedRange.current = null;
    onPick(color);
    setPopup(null);
    setPickingCustom(false);
  };

  return (
    <div ref={rootRef} className="shrink-0">
      <ToolbarButton onClick={toggle} active={popup !== null} title={title}>
        {icon}
      </ToolbarButton>

      {popup && (
        <div
          onMouseDown={(e) => e.preventDefault()}
          className="fixed z-50 flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-2 shadow-float"
          style={popup}
        >
          {colors.map(({ color, label }) => (
            <button
              key={color}
              type="button"
              onClick={() => pick(color)}
              title={t(label)}
              className={swatch}
              style={{ backgroundColor: color }}
            >
              {sample}
            </button>
          ))}
          <button type="button" onClick={() => pick(clear.color)} title={clear.title} className={`${swatch} bg-white`}>
            <PiX className="size-3.5 text-red-700" />
          </button>
          <button
            type="button"
            onClick={() => {
              setPopup(null);
              setPickingCustom(true);
            }}
            title={t("custom")}
            className={`${swatch} bg-[conic-gradient(#e11d48,#eab308,#16a34a,#2563eb,#e11d48)]`}
          />
        </div>
      )}

      {pickingCustom && (
        <Dialog
          title={title}
          onClose={() => setPickingCustom(false)}
          footer={
            <button type="button" className={buttonClass()} onClick={() => pick(custom)}>
              {t("apply")}
            </button>
          }
        >
          <HexColorPicker style={{ width: "100%" }} color={custom} onChange={setCustom} />
        </Dialog>
      )}
    </div>
  );
}
