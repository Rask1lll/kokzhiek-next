"use client";

import { ReactNode, useState, useRef, useEffect } from "react";
import { useTranslations } from "next-intl";
import { PiArrowDown, PiArrowLeft, PiArrowRight, PiArrowUp, PiCaretDoubleDown, PiCaretDoubleUp, PiSlidersHorizontal, PiTrash } from "react-icons/pi";

import { MenuItem, menuClass } from "./editorUi";

type WidgetMenuProps = {
  onDelete: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onMoveLeft?: () => void;
  onMoveRight?: () => void;
  onMoveToBlockUp?: () => void;
  onMoveToBlockDown?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  canMoveLeft?: boolean;
  canMoveRight?: boolean;
  canMoveToBlockUp?: boolean;
  canMoveToBlockDown?: boolean;
  isDeleting?: boolean;
  children?: ReactNode;
};

export default function WidgetMenu({
  onDelete,
  onMoveUp,
  onMoveDown,
  onMoveLeft,
  onMoveRight,
  onMoveToBlockUp,
  onMoveToBlockDown,
  canMoveUp = false,
  canMoveDown = false,
  canMoveLeft = false,
  canMoveRight = false,
  canMoveToBlockUp = false,
  canMoveToBlockDown = false,
  isDeleting = false,
  children,
}: WidgetMenuProps) {
  const t = useTranslations("blockEditor");
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const moves = [
    { show: canMoveUp, run: onMoveUp, icon: <PiArrowUp />, label: t("moveWidgetUp") },
    { show: canMoveDown, run: onMoveDown, icon: <PiArrowDown />, label: t("moveWidgetDown") },
    { show: canMoveLeft, run: onMoveLeft, icon: <PiArrowLeft />, label: t("moveWidgetLeft") },
    { show: canMoveRight, run: onMoveRight, icon: <PiArrowRight />, label: t("moveWidgetRight") },
    { show: canMoveToBlockUp, run: onMoveToBlockUp, icon: <PiCaretDoubleUp />, label: t("moveToBlockUp") },
    { show: canMoveToBlockDown, run: onMoveToBlockDown, icon: <PiCaretDoubleDown />, label: t("moveToBlockDown") },
  ].filter((move) => move.show);

  return (
    <div className="relative" ref={menuRef} onKeyDown={(e) => e.key === "Escape" && setIsOpen(false)}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="grid size-9 place-items-center rounded-lg border border-slate-300 bg-white text-lg text-slate-700 transition-colors hover:border-blue-700 hover:text-blue-700 aria-expanded:border-blue-700 aria-expanded:text-blue-700"
        title={t("widgetMenu")}
        aria-label={t("widgetMenu")}
        aria-expanded={isOpen}
      >
        <PiSlidersHorizontal />
      </button>

      {isOpen && (
        <div className={`${menuClass} w-64`}>
          {children}
          {children && <div className="mx-3 my-1.5 border-t border-slate-200" />}
          {moves.map((move) => (
            <MenuItem
              key={move.label}
              icon={move.icon}
              onClick={() => {
                move.run?.();
                setIsOpen(false);
              }}
            >
              {move.label}
            </MenuItem>
          ))}
          {moves.length > 0 && <div className="mx-3 my-1.5 border-t border-slate-200" />}
          <MenuItem
            danger
            icon={<PiTrash />}
            disabled={isDeleting}
            onClick={() => {
              onDelete();
              setIsOpen(false);
            }}
          >
            {t("deleteWidget")}
          </MenuItem>
        </div>
      )}
    </div>
  );
}
