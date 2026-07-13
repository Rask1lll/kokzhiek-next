"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { patternTile } from "@/app/components/mosaic/tiles";
import type { BookStatus } from "@/app/types/book";

/** Вместо фото у каждого человека своя плитка, она выбирается по id */
export function Avatar({ id, name, className = "size-9" }: { id: number; name?: string; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={`shrink-0 rounded-[10px] ${className}`} role={name ? "img" : undefined} aria-label={name} aria-hidden={!name}>
      {name && <title>{name}</title>}
      {patternTile(id, { x: 0, y: 0 })}
    </svg>
  );
}

const TONE = {
  neutral: "bg-slate-100 text-slate-700",
  outline: "bg-white text-slate-600 ring-1 ring-inset ring-slate-300",
  ice: "bg-ice text-blue-800",
  sun: "bg-sun text-ink",
  leaf: "bg-leaf text-white",
  mint: "bg-mint/60 text-ink",
  red: "bg-red-50 text-red-700",
};
export type Tone = keyof typeof TONE;

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-xs font-medium ${TONE[tone]}`}>
      {children}
    </span>
  );
}

const STATUS_TONE: Record<BookStatus, Tone> = {
  draft: "neutral",
  pending: "sun",
  published: "leaf",
  archived: "outline",
};

export function StatusBadge({ status }: { status: BookStatus }) {
  const t = useTranslations("status");
  return <Badge tone={STATUS_TONE[status]}>{t(status)}</Badge>;
}

export function PageHeader({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="text-balance text-[28px] font-bold leading-tight tracking-[-0.02em] sm:text-[32px]">{title}</h1>
        {children && <p className="mt-1.5 text-base text-slate-600">{children}</p>}
      </div>
      {action}
    </div>
  );
}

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
