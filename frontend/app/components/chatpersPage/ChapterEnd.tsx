"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { PiArrowRight } from "react-icons/pi";
import { Horizon } from "@/app/components/mosaic/tiles";
import { buttonClass } from "@/app/components/ui/button";
import type { Chapter } from "@/app/types/chapter";

/** Конец главы: солнце встаёт из книги, когда ученик докрутил до него */
export default function ChapterEnd({ bookId, next }: { bookId: string; next: Chapter | null }) {
  const t = useTranslations("chapterEnd");
  const ref = useRef<HTMLElement>(null);
  const [isSeen, setIsSeen] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setIsSeen(true), { threshold: 0.5 });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      style={{ "--turn": isSeen ? 0 : -9 } as CSSProperties}
      className="mt-14 grid items-center overflow-hidden rounded-2xl bg-ice/60 sm:grid-cols-[200px_1fr] print:hidden"
    >
      <svg viewBox="0 0 300 300" className="aspect-[5/3] w-full sm:aspect-square" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <Horizon x={0} y={0} />
      </svg>
      <div className="px-6 py-7 sm:px-10">
        <p className="text-2xl font-bold tracking-tight">{t("done")}</p>
        <p className="mt-2 text-base leading-relaxed text-slate-700">{next ? t("next", { title: next.title }) : t("last")}</p>
        <Link
          href={next ? `/books/book/chapter?chapter=${next.id}&book=${bookId}` : `/books/book?book=${bookId}`}
          className={buttonClass("primary", "lg", "mt-5")}
        >
          {next ? t("nextButton") : t("toBook")}
          <PiArrowRight className="size-5" />
        </Link>
      </div>
    </section>
  );
}
