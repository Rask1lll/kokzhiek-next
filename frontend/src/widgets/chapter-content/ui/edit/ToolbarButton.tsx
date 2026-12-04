import type { ReactNode } from "react";

type ToolbarButtonProps = { onClick: () => void; active?: boolean; title: string; children: ReactNode };

export function ToolbarButton({ onClick, active, title, children }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      // Чтобы с текста не слетало выделение
      onMouseDown={(e) => e.preventDefault()}
      title={title}
      className={`grid size-9 shrink-0 place-items-center rounded-lg text-lg transition-colors ${
        active ? "bg-ice text-blue-700" : "text-slate-700 hover:bg-slate-100"
      }`}
    >
      {children}
    </button>
  );
}

/** Группа кнопок с чертой справа */
export function ToolbarGroup({ children }: { children: ReactNode }) {
  return (
    <div className="mr-1 flex shrink-0 items-center border-r border-slate-200 pr-1 last:mr-0 last:border-r-0 last:pr-0">
      {children}
    </div>
  );
}

/** Значок, которого нет в наборе Phosphor */
export function LineIcon({ paths }: { paths: string[] }) {
  return (
    <svg
      className="size-4.5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
