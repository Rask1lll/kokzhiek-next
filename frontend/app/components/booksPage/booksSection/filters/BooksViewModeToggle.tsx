"use client";

import { useTranslations } from "next-intl";
import { PiListBullets, PiSquaresFour } from "react-icons/pi";

export type ViewMode = "list" | "grid";

type BooksViewModeToggleProps = {
  mode: ViewMode;
  onChange: (mode: ViewMode) => void;
};

const MODES = [
  { id: "grid", icon: PiSquaresFour, label: "viewGrid" },
  { id: "list", icon: PiListBullets, label: "viewList" },
] as const;

export default function BooksViewModeToggle({ mode, onChange }: BooksViewModeToggleProps) {
  const t = useTranslations("filters");
  return (
    <div className="flex h-10 items-center gap-1 rounded-[10px] border border-slate-300 p-1">
      {MODES.map(({ id, icon: Icon, label }) => (
        <button
          key={id}
          type="button"
          title={t(label)}
          aria-label={t(label)}
          aria-pressed={mode === id}
          onClick={() => onChange(id)}
          className={`grid h-full min-w-9 flex-1 place-items-center rounded-md transition-colors ${
            mode === id ? "bg-ice text-blue-800" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Icon className="size-5" />
        </button>
      ))}
    </div>
  );
}
