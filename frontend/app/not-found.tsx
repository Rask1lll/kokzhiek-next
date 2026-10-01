import Link from "next/link";
import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";
import { Horizon } from "./components/mosaic/tiles";
import { buttonClass } from "./components/ui/button";

export default function NotFound() {
  const t = useTranslations("notFoundPage");
  return (
    <main className="grid min-h-dvh place-items-center px-5 py-10">
      <div className="flex max-w-md flex-col items-center text-center">
        {/* Солнце село за книгу */}
        <svg viewBox="0 0 300 300" className="w-64 rounded-2xl" style={{ "--turn": -9 } as CSSProperties} aria-hidden="true">
          <Horizon x={0} y={0} />
        </svg>
        <h1 className="mt-8 text-balance text-[32px] font-bold leading-tight tracking-[-0.02em]">{t("title")}</h1>
        <p className="mt-2 text-base text-slate-600">{t("text")}</p>
        <Link href="/books" className={buttonClass("primary", "lg", "mt-7")}>
          {t("action")}
        </Link>
      </div>
    </main>
  );
}
