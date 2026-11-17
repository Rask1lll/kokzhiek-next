"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { splitTemplate } from "@/entities/question";
import { TaskFooter } from "./TaskFooter";
import { taskView, type TaskViewProps } from "./TaskView";

function DragDrop({ question, options, attempt }: TaskViewProps) {
  const t = useTranslations("taskView");
  const [chosenId, setChosenId] = useState<number | undefined>();
  /** id пропуска -> id карточки */
  const [placements, setPlacements] = useState<Record<string, string>>({});

  const cells = (question.data?.cells as string[]) ?? [];
  const usedIds = Object.values(placements);
  const freeCards = options.filter((option) => !usedIds.includes(String(option.id)));

  // С выбранной карточкой клик ставит её в пропуск (прежняя вернётся к остальным), без неё - освобождает пропуск
  const clickGap = (cellId: string) => {
    setPlacements((prev) => {
      const next = { ...prev };
      if (chosenId) next[cellId] = String(chosenId);
      else delete next[cellId];
      return next;
    });
    setChosenId(undefined);
    attempt.reset();
  };

  return (
    <>
      <div className="whitespace-pre-wrap text-lg leading-[2.6] text-slate-900 sm:text-xl sm:leading-[2.6]">{splitTemplate(question.body, 3).map(({ text, key }, index) => {
          if (!key || !cells.includes(key)) return <span key={index}>{text}</span>;
          const card = options.find((option) => String(option.id) === placements[key]);
          return (
            <button
              key={index}
              type="button"
              onClick={() => clickGap(key)}
              disabled={!card && !chosenId}
              aria-label={card?.body || t("gap", { n: cells.indexOf(key) + 1 })}
              className={`mx-1 inline-flex min-h-11 min-w-24 max-w-full flex-col items-center justify-center rounded-[10px] border-2 px-3 py-1 align-middle font-medium leading-snug transition-colors disabled:!opacity-100 ${
                card
                  ? "border-blue-700 bg-ice/60 text-blue-800"
                  : chosenId
                    ? "border-dashed border-blue-700 bg-ice/40 hover:bg-ice"
                    : "border-dashed border-slate-400 bg-white"
              }`}
            >
              {card?.body}
              {card?.image_url && <Image src={card.image_url} height={150} width={150} alt={card.body} className="h-auto max-w-32 rounded-md" />}
            </button>
          );
        })}</div>

      <div className="mt-6 rounded-xl bg-slate-100 p-4">
        <p className="text-sm font-medium text-slate-600" aria-live="polite">
          {chosenId
            ? t("cardPicked", { text: options.find((option) => option.id === chosenId)?.body || t("image") })
            : freeCards.length > 0
              ? t("cardsHint")
              : t("cardsUsed")}
        </p>
        {freeCards.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2.5">
            {freeCards.map((option) => {
              const isChosen = chosenId === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isChosen}
                  onClick={() => setChosenId(isChosen ? undefined : option.id)}
                  className={`min-h-11 max-w-full rounded-[10px] border-2 px-4 py-1.5 text-lg font-medium leading-snug transition-colors wrap-anywhere ${
                    isChosen ? "border-blue-700 bg-blue-700 text-white" : "border-slate-300 bg-white text-slate-900 hover:border-blue-700"
                  }`}
                >
                  {option.body}
                  {option.image_url && (
                    <Image src={option.image_url} height={150} width={150} alt={option.body} className="mt-1 h-auto max-w-32 rounded-md" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <TaskFooter attempt={attempt} disabled={Object.keys(placements).length === 0} onSubmit={() => attempt.send({ placements })} />
    </>
  );
}

export const DragDropView = taskView(DragDrop, { ownBody: true, isEmpty: (question) => !question.body });
