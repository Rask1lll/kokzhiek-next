"use client";

import { useTranslations } from "next-intl";
import { useGlossary } from "@/entities/glossary";
import { useSearchParams } from "@/shared/lib/navigation";
import { groupByLetter } from "../../lib/groupByLetter";

/** Все слова книги по алфавиту */
export function GlossaryView() {
  const t = useTranslations("glossary");
  const { words } = useGlossary(useSearchParams().get("book"));

  if (!words?.length) {
    return <div className="w-full p-6 text-center text-slate-500">{t(words ? "empty" : "loading")}</div>;
  }

  return (
    <div className="w-full">
      <h2 className="mb-6 text-2xl font-bold tracking-tight">{t("title")}</h2>
      <div className="space-y-6">
        {groupByLetter(words).map((group) => (
          <div key={group.letter} className="flex gap-4 sm:gap-6">
            <h3 className="grid size-11 shrink-0 place-items-center rounded-[10px] bg-blue-700 text-xl font-bold text-white">
              {group.letter}
            </h3>
            <ul className="min-w-0 flex-1 list-none divide-y divide-slate-200">
              {group.words.map((word) => (
                <li key={word.id} className="grid gap-x-6 py-2.5 text-[17px] leading-snug sm:grid-cols-2">
                  <span className="font-semibold">{word.word}</span>
                  <span className="text-slate-700">{word.translation}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
