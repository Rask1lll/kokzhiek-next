"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";

type DividerWidgetProps = {
  value: string; // JSON: { style: "solid" | "dashed" | "dotted", thickness: 1-4 }
  onChange: (value: string) => void;
};

type DividerStyle = "solid" | "dashed" | "dotted";
type DividerThickness = 1 | 2 | 3 | 4;

type DividerData = {
  style: DividerStyle;
  thickness: DividerThickness;
};

const thicknessClasses: Record<DividerThickness, string> = {
  1: "border-t",
  2: "border-t-2",
  3: "border-t-4",
  4: "border-t-8",
};

function parseDividerData(value: string): DividerData {
  try {
    const parsed = JSON.parse(value);
    if (parsed && parsed.style && parsed.thickness) {
      return parsed;
    }
  } catch {
    // Default values
  }
  return { style: "solid", thickness: 1 };
}

export default function DividerWidget({ value, onChange }: DividerWidgetProps) {
  const tr = useTranslations("richText");
  const data = useMemo(() => parseDividerData(value), [value]);

  const updateData = (newData: DividerData) => {
    onChange(JSON.stringify(newData));
  };

  const handleStyleChange = (style: DividerStyle) => {
    updateData({ ...data, style });
  };

  const handleThicknessChange = (thickness: DividerThickness) => {
    updateData({ ...data, thickness });
  };

  const borderStyleClass =
    data.style === "dashed"
      ? "border-dashed"
      : data.style === "dotted"
      ? "border-dotted"
      : "border-solid";

  const chip = (active: boolean) =>
    `h-9 min-w-9 rounded-lg px-2.5 text-sm font-semibold transition-colors ${
      active ? "bg-ice text-blue-700" : "text-slate-700 hover:bg-slate-100"
    }`;

  return (
    <div className="w-full pb-2">
      <div className="mb-5 mr-11 flex w-fit flex-wrap items-center rounded-xl border border-slate-200 bg-white p-1">
        <div role="group" aria-label={tr("lineStyle")} className="mr-1 flex border-r border-slate-200 pr-1">
          {(["solid", "dashed", "dotted"] as DividerStyle[]).map((style) => (
            <button key={style} type="button" aria-pressed={data.style === style} onClick={() => handleStyleChange(style)} className={chip(data.style === style)}>
              {tr(style)}
            </button>
          ))}
        </div>
        <div role="group" aria-label={tr("thickness")} className="flex">
          {([1, 2, 3, 4] as DividerThickness[]).map((thickness) => (
            <button
              key={thickness}
              type="button"
              aria-pressed={data.thickness === thickness}
              aria-label={`${tr("thickness")} ${thickness}`}
              onClick={() => handleThicknessChange(thickness)}
              className={chip(data.thickness === thickness)}
            >
              {thickness}
            </button>
          ))}
        </div>
      </div>
      <hr className={`w-full border-slate-300 ${thicknessClasses[data.thickness]} ${borderStyleClass}`} />
    </div>
  );
}
