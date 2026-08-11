"use client";

import { useTranslations } from "next-intl";

type SubheadingWidgetProps = {
  value: string;
  onChange: (value: string) => void;
};

export default function SubheadingWidget({
  value,
  onChange,
}: SubheadingWidgetProps) {
  const tr = useTranslations("richText");
  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const target = e.target;
    target.style.height = "auto";
    target.style.height = `${target.scrollHeight}px`;
    onChange(target.value);
  };

  return (
    <textarea
      spellCheck
      className="w-full min-h-[32px] [field-sizing:content] text-xl leading-snug font-semibold text-slate-800 bg-transparent border-none outline-none placeholder:text-slate-500 resize-none overflow-hidden"
      placeholder={tr("subheading")}
      value={value}
      onChange={handleInput}
    />
  );
}
