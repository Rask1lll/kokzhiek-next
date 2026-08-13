"use client";

import { useState } from "react";
import { buttonClass } from "@/app/components/ui/button";
import { useTranslations } from "next-intl";

type EmbedWidgetProps = {
  value: string;
  onChange: (value: string) => void;
};

export default function EmbedWidget({ value, onChange }: EmbedWidgetProps) {
  const t = useTranslations("widgetTypes");
  const [isEditing, setIsEditing] = useState(!value);

  const handleSave = () => {
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="w-full space-y-3 pr-11">
        <label className="block text-sm font-medium text-slate-700">
          {t("embedLabel")}
        </label>
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={t.raw("embedPlaceholder")}
          className="h-32 w-full resize-y rounded-[10px] border border-slate-300 bg-white p-3.5 font-mono text-sm outline-none focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20"
        />
        <button
          onClick={handleSave}
          disabled={!value.trim()}
          className={buttonClass("primary", "sm")}
        >
          {t("embedRun")}
        </button>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div
        className="w-full overflow-hidden rounded-2xl border border-slate-200 bg-white [&_iframe]:max-w-full"
        dangerouslySetInnerHTML={{ __html: value }}
      />
      <button
        onClick={() => setIsEditing(true)}
        className={buttonClass("secondary", "sm", "mt-3")}
      >
        {t("embedEdit")}
      </button>
    </div>
  );
}
