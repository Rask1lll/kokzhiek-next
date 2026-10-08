"use client";

import { useTranslations } from "next-intl";

type AudioViewProps = {
  value: string;
  text?: string;
};

export default function AudioView({ value, text }: AudioViewProps) {
  const t = useTranslations("viewBlock");

  if (!value) {
    return (
      <div className="grid w-full place-items-center rounded-2xl bg-slate-100 py-5 text-slate-600">
        {t("noAudio")}
      </div>
    );
  }

  return (
    <div className="w-full space-y-3 rounded-2xl bg-ice/60 p-4">
      {text && <p className="text-lg font-semibold leading-snug">{text}</p>}
      <audio src={value} controls className="w-full"></audio>
    </div>
  );
}
