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
      {/* @ts-expect-error: react-katex types may not be installed */}
      <BlockMath math={value} />
    </div>
  );
}

