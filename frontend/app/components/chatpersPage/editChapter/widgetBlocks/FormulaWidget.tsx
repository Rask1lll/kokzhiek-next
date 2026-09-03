"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";

type FormulaWidgetProps = {
  value: string;
  onChange: (value: string) => void;
};

const BlockMath = dynamic(
  () => import("react-katex").then((mod) => mod.BlockMath),
  { ssr: false }
);

export default function FormulaWidget({ value, onChange }: FormulaWidgetProps) {
  const tr = useTranslations("richText");
  return (
    <div className="space-y-3 pr-11">
      <textarea
        spellCheck={false}
        className="min-h-20 w-full rounded-[10px] border border-slate-300 bg-white px-3.5 py-3 font-mono text-[15px] outline-none focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20 placeholder:font-sans placeholder:text-slate-500"
        placeholder={tr.raw("formula")}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <div className="overflow-x-auto overflow-y-hidden rounded-xl bg-slate-50 px-4 text-xl">
          {/* @ts-expect-error: react-katex types may not be installed */}
          <BlockMath math={value} />
        </div>
      )}
    </div>
  );
}
