"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { PiX } from "react-icons/pi";
import { shuffle } from "../lib/shuffle";
import { TaskFooter } from "./TaskFooter";
import { taskView, type TaskViewProps } from "./TaskView";

type Column = { id: string; question: string };

/** Ученик выбирает карточку, потом столбец, куда её положить */
function Sort({ question, options, attempt }: TaskViewProps) {
  const t = useTranslations("taskView");
  const [cards] = useState(() => shuffle(options));
  const [selectedId, setSelectedId] = useState<number | undefined>();
  /** id карточки -> id столбца */
  const [assignments, setAssignments] = useState<Record<string, string>>({});

  const columns = (question.data?.columns as Column[]) ?? [];
  const freeCards = cards.filter((card) => !(String(card.id) in assignments));
  const selectedCard = cards.find((card) => card.id === selectedId);

  const drop = (columnId: string) => {
    setAssignments((prev) => ({ ...prev, [String(selectedId)]: columnId }));
    setSelectedId(undefined);
    attempt.reset();
  };

  const takeBack = (cardId: number | undefined) => {
    setAssignments((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => id !== String(cardId))));
    attempt.reset();
  };

  return (
    <>
      <div className="rounded-xl bg-slate-100 p-4">
        <p className="text-sm font-medium text-slate-600" aria-live="polite">
          {selectedCard
            ? t("cardPicked", { text: selectedCard.body || t("image") })
            : freeCards.length > 0
              ? t("cardsHint")
              : t("cardsUsed")}
        </p>
        {freeCards.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2.5">
            {freeCards.map((card) => {
              const isSelected = selectedId === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(isSelected ? undefined : card.id)}
                  className={`flex min-h-11 max-w-full items-center gap-2.5 rounded-[10px] border-2 px-4 py-1.5 text-left text-lg font-medium leading-snug transition-colors ${
                    isSelected ? "border-blue-700 bg-blue-700 text-white" : "border-slate-300 bg-white text-slate-900 hover:border-blue-700"
                  }`}
                >
                  {card.image_url && (
                    <span className="relative size-12 shrink-0">
                      <Image src={card.image_url} alt="" fill className="rounded-md object-cover" unoptimized />
                    </span>
                  )}
                  <span className="wrap-anywhere">{card.body || t("empty")}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-4 grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))" }}>
        {columns.map((col, index) => {
          const title = col.question || t("column", { n: index + 1 });
          const canDrop = selectedId !== undefined;
          return (
            <div
              key={col.id}
              className={`relative min-h-40 rounded-xl border-2 p-4 transition-colors ${
                canDrop ? "border-dashed border-blue-700 bg-ice/40 hover:bg-ice" : "border-slate-200 bg-white"
              }`}
            >
              <h4 className="text-lg font-semibold leading-snug wrap-anywhere">{title}</h4>
              <ul className="mt-3 space-y-2">
                {cards.filter((card) => assignments[String(card.id)] === col.id).map((card) => (
                  <li key={card.id} className="flex items-center gap-2.5 rounded-[10px] bg-ice py-1 pl-3 pr-1 text-blue-900">
                    {card.image_url && (
                      <span className="relative size-10 shrink-0">
                        <Image src={card.image_url} alt="" fill className="rounded-md object-cover" unoptimized />
                      </span>
                    )}
                    <span className="min-w-0 flex-1 text-base font-medium leading-snug wrap-anywhere sm:text-lg">{card.body || t("empty")}</span>
                    <button
                      type="button"
                      onClick={() => takeBack(card.id)}
                      aria-label={t("returnCard", { text: card.body })}
                      className="grid size-9 shrink-0 place-items-center rounded-lg text-slate-600 hover:bg-white hover:text-ink"
                    >
                      <PiX className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
              {/* Пока карточка выбрана, весь столбец - одна большая кнопка */}
              {canDrop && (
                <button
                  type="button"
                  onClick={() => drop(col.id)}
                  aria-label={`${t("dropHere")}: ${title}`}
                  className="absolute inset-0 rounded-xl"
                />
              )}
            </div>
          );
        })}
      </div>

      <TaskFooter attempt={attempt} disabled={Object.keys(assignments).length === 0} onSubmit={() => attempt.send({ assignments })} />
    </>
  );
}

export const SortView = taskView(Sort, {
  isEmpty: (question) => !(question.data?.columns as Column[] | undefined)?.length,
});
