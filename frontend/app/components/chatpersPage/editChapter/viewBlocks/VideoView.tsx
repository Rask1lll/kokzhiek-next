"use client";

import { useTranslations } from "next-intl";

type VideoViewProps = {
  value: string;
  text?: string;
};

export default function VideoView({ value, text }: VideoViewProps) {
  const t = useTranslations("viewBlock");

  if (!value) {
    return (
      <div className="grid h-40 w-full place-items-center rounded-2xl bg-slate-100 text-slate-600">
        {t("noVideo")}
      </div>
    );
  }

  return (
    <div className="w-full space-y-3">
      {text && <p className="text-lg font-semibold leading-snug">{text}</p>}
      <video
        src={value}
        controls
        className="w-full max-h-[520px] rounded-2xl bg-ink"
      ></video>
    </div>
  );
}
