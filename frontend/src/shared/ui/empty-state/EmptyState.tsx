import type { ReactNode } from "react";

/** Пустой экран: три плитки, одна фраза, одно действие */
export function EmptyState({ tiles, title, children }: { tiles: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-5 py-14 text-center">
      <svg viewBox="0 0 300 100" className="w-60 rounded-2xl" aria-hidden="true">
        {tiles}
      </svg>
      <p className="mt-6 text-balance text-lg font-semibold">{title}</p>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
