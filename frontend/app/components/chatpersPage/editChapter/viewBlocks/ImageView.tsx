"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { PiX } from "react-icons/pi";

type ImageViewProps = {
  value: string;
  text?: string;
};

export default function ImageView({ value, text }: ImageViewProps) {
  const t = useTranslations("viewBlock");
  const tCommon = useTranslations("common");
  const [isOpen, setIsOpen] = useState(false);

  if (!value) {
    return (
      <div className="grid h-40 w-full place-items-center rounded-2xl bg-slate-100 text-slate-600">
        {t("noImage")}
      </div>
    );
  }

  return (
    <>
      <div className="w-full space-y-3">
        {text && <p className="text-lg font-semibold leading-snug">{text}</p>}
        <button type="button" onClick={() => setIsOpen(true)} title={t("zoom")} aria-label={t("zoom")} className="block w-full cursor-zoom-in! rounded-2xl">
          <img src={value} alt={text || ""} className="h-auto max-h-[520px] w-full rounded-2xl object-contain" />
        </button>
      </div>

      {isOpen && (
        <div
          className="fixed inset-0 z-[200] flex cursor-zoom-out items-center justify-center bg-ink/90 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setIsOpen(false)}
          onKeyDown={(e) => e.key === "Escape" && setIsOpen(false)}
        >
          <button
            type="button"
            autoFocus
            aria-label={tCommon("close")}
            onClick={() => setIsOpen(false)}
            className="absolute right-4 top-4 z-10 grid size-11 place-items-center rounded-[10px] bg-white text-ink hover:bg-ice"
          >
            <PiX className="w-6 h-6" />
          </button>
          <img
            src={value}
            alt={text || ""}
            className="max-h-[92dvh] max-w-full cursor-default rounded-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}
