"use client";

import { useTranslations } from "next-intl";

type QuoteWidgetProps = {
  value: string;
  onChange: (value: string) => void;
};

export default function QuoteWidget({ value, onChange }: QuoteWidgetProps) {
  const tr = useTranslations("richText");
  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const target = e.target;
    target.style.height = "auto";
    target.style.height = `${target.scrollHeight}px`;
    onChange(target.value);
  };

  return (
    <div className="border-l-4 border-sun py-1 pl-5">
      <textarea
        className="block w-full resize-none overflow-hidden bg-transparent text-xl font-medium leading-snug outline-none [field-sizing:content] placeholder:text-slate-500"
        placeholder={tr("quote")}
        value={value}
        onChange={handleInput}
      />
    </div>
  );
}
