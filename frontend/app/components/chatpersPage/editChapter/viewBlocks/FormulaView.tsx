"use client";

import dynamic from "next/dynamic";

type FormulaViewProps = {
  value: string;
};

const BlockMath = dynamic(
  () => import("react-katex").then((mod) => mod.BlockMath),
  { ssr: false }
);

export default function FormulaView({ value }: FormulaViewProps) {
  if (!value) {
    return null;
  }

  return (
    <div className="overflow-x-auto overflow-y-hidden text-xl">
      <BlockMath math={value} />
    </div>
  );
}

