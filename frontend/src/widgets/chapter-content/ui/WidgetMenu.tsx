"use client";

import { ReactNode, useState, useRef, useEffect } from "react";
import { useTranslations } from "next-intl";
import { PiArrowDown, PiArrowLeft, PiArrowRight, PiArrowUp, PiCaretDoubleDown, PiCaretDoubleUp, PiSlidersHorizontal, PiTrash } from "react-icons/pi";
import { menuClass, MenuItem } from "@/shared/ui/editor";
import type { MoveDirection, WidgetMoves } from "../model/useWidgetMoves";

type WidgetMenuProps = {
  moves: WidgetMoves;
  onDelete: () => void;
  isDeleting?: boolean;
  /** Настройки самого виджета, они идут первыми */
  children?: ReactNode;
};

const MOVES: { direction: MoveDirection; icon: ReactNode; label: string }[] = [
  { direction: "up", icon: <PiArrowUp />, label: "moveWidgetUp" },
  { direction: "down", icon: <PiArrowDown />, label: "moveWidgetDown" },
  { direction: "left", icon: <PiArrowLeft />, label: "moveWidgetLeft" },
  { direction: "right", icon: <PiArrowRight />, label: "moveWidgetRight" },
  { direction: "blockUp", icon: <PiCaretDoubleUp />, label: "moveToBlockUp" },
  { direction: "blockDown", icon: <PiCaretDoubleDown />, label: "moveToBlockDown" },
];

export function WidgetMenu({ moves, onDelete, isDeleting = false, children }: WidgetMenuProps) {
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

  const available = MOVES.filter(({ direction }) => moves[direction]);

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
          {available.map((move) => (
            <MenuItem
              key={t(move.label)}
              icon={move.icon}
              onClick={() => {
                moves[move.direction]?.();
                setIsOpen(false);
              }}
            >
              {t(move.label)}
            </MenuItem>
          ))}
          {available.length > 0 && <div className="mx-3 my-1.5 border-t border-slate-200" />}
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
