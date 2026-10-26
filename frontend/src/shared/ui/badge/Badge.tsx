import type { ReactNode } from "react";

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
