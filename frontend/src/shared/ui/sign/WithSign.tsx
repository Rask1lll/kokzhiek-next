"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

const SIZE: Record<string, string> = { sm: "w-6 h-6", md: "w-8 h-8", lg: "w-12 h-12", xl: "w-16 h-16" };
/** На сколько вынести знак на поле, чтобы он не задел текст */
const OFFSET: Record<string, string> = { sm: "-left-8", md: "-left-10", lg: "-left-14", xl: "-left-18" };

type WithSignProps = {
  url?: string | null;
  size?: string;
  /** absolute - на поле слева, иначе в строке с содержимым */
  mode?: string;
  children: ReactNode;
};

/** Условный знак учебника («запомни», «выучи») рядом с содержимым */
export function WithSign({ url, size = "md", mode, children }: WithSignProps) {
  const t = useTranslations("editorUi");
  if (!url) return children;

  const key = size in SIZE ? size : "md";
  const image = <img src={url} alt={t("signTitle")} className={`${SIZE[key]} shrink-0 object-contain`} />;

  if (mode === "absolute") {
    return (
      <div className="relative">
        <div className={`absolute top-0 ${OFFSET[key]}`}>{image}</div>
        <div>{children}</div>
      </div>
    );
  }
  return (
    <div className="flex items-start gap-2">
      {image}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
