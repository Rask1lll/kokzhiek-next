"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";

type HeadingWidgetProps = {
  value: string; // JSON: { level: 1-6, text: "..." }
  onChange: (value: string) => void;
};

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

type HeadingData = {
  level: HeadingLevel;
  text: string;
};

const headingStyles: Record<HeadingLevel, string> = {
  1: "text-[32px] font-bold",
  2: "text-[28px] font-bold",
  3: "text-2xl font-bold",
  4: "text-xl font-semibold",
  5: "text-lg font-semibold",
  6: "text-base font-semibold",
};

function parseHeadingData(value: string): HeadingData {
  try {
    const parsed = JSON.parse(value);
    if (
      parsed &&
      typeof parsed.level === "number" &&
      typeof parsed.text === "string"
    ) {
      return parsed;
    }
  } catch {
    // If not JSON, treat as plain text with default level
  }
  return { level: 1, text: value || "" };
}

export default function HeadingWidget({ value, onChange }: HeadingWidgetProps) {
  const tr = useTranslations("richText");
  const data = useMemo(() => parseHeadingData(value), [value]);

  const updateData = (newData: HeadingData) => {
    onChange(JSON.stringify(newData));
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const target = e.target;
    target.style.height = "auto";
    target.style.height = `${target.scrollHeight}px`;
    updateData({ ...data, text: target.value });
  };

  const handleLevelChange = (level: HeadingLevel) => {
    updateData({ ...data, level });
  };

  return (
    <div className="relative w-full">
      {/* Level selector */}
      <div
        className="text-tools flex w-fit items-center rounded-xl border border-slate-200 bg-white p-1"
      >
        {([1, 2, 3, 4, 5, 6] as HeadingLevel[]).map((level) => (
          <button
            key={level}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => handleLevelChange(level)}
            aria-label={tr("headingLevel", { n: level })}
            aria-pressed={data.level === level}
            className={`h-9 min-w-9 rounded-lg px-1.5 text-sm font-semibold transition-colors ${
              data.level === level
                ? "bg-ice text-blue-700"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            H{level}
          </button>
        ))}
      </div>

      {/* Heading input */}
      <textarea
        spellCheck
        className={`w-full min-h-[40px] [field-sizing:content] leading-tight tracking-tight bg-transparent border-none outline-none placeholder:text-slate-500 resize-none overflow-hidden text-slate-900 ${
          headingStyles[data.level]
        }`}
        placeholder={tr("heading")}
        value={data.text}
        onChange={handleTextChange}
      />
    </div>
  );
}
