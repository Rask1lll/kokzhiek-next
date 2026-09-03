"use client";

import { useTranslations } from "next-intl";

type GenericWidgetProps = {
  type: string;
};

export default function GenericWidget({ type }: GenericWidgetProps) {
  const tr = useTranslations("richText");
  return (
    <div className="rounded-xl bg-slate-100 p-4 text-center text-[15px] text-slate-600">
      {tr("later", { type })}
    </div>
  );
}
