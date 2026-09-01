"use client";

import { useState, useMemo } from "react";
import { useQuestions } from "@/app/hooks/useQuestions";
import { useAttempt } from "@/app/hooks/useAttempt";
import TaskViewWrapper from "./TaskViewWrapper";
import Image from "next/image";
import { useTranslations } from "next-intl";
import TaskFooter from "./TaskFooter";

type DragDropViewProps = {
  widgetId: number;
};

export default function DragDropView({ widgetId }: DragDropViewProps) {
  const t = useTranslations("taskView");
  const { questions } = useQuestions(widgetId);
  const { loading, error, submit } = useAttempt(widgetId);
  const [chosenElement, setChosenElement] = useState<number | null>(null);
  const [cellToCardMap, setCellToCardMap] = useState<Map<string, number>>(
    new Map(),
  );
  const [result, setResult] = useState<{
    is_correct: boolean;
    points_earned: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const questionsArray = questions;
  const currentQuestion = questionsArray.length > 0 ? questionsArray[0] : null;
  const body = currentQuestion?.body || "";
  const data = currentQuestion?.data as { cells?: string[] } | undefined;

  const cells = useMemo(() => data?.cells || [], [data?.cells]);
  const options = useMemo(
    () => currentQuestion?.options || [],
    [currentQuestion?.options],
  );

  const usedCardIds = useMemo(() => new Set(cellToCardMap.values()), [cellToCardMap]);
  const availableCards = options.filter((opt) => opt.id && !usedCardIds.has(opt.id));

  // С выбранной карточкой клик ставит её в пропуск (прежняя вернётся к остальным), без неё - освобождает пропуск
  const handleCellClick = (cellId: string) => {
    setCellToCardMap((prev) => {
      const next = new Map(prev);
      if (chosenElement) next.set(cellId, chosenElement);
      else next.delete(cellId);
      return next;
    });
    setChosenElement(null);
    setResult(null);
  };

  // Render text with inline cell placeholders
  const renderContent = () => {
    const parts = body.split(/(\{\{\{[^}]+\}\}\})/g);

    let gapNumber = 0;

    return parts.map((part, index) => {
      const cellId = part.match(/\{\{\{([^}]+)\}\}\}/)?.[1];
      if (!cellId || !cells.includes(cellId)) return <span key={index}>{part}</span>;

      gapNumber++;
      const card = options.find((opt) => opt.id === cellToCardMap.get(cellId));
      return (
        <button
          key={index}
          type="button"
          onClick={() => handleCellClick(cellId)}
          disabled={!card && !chosenElement}
          aria-label={card?.body || t("gap", { n: gapNumber })}
          className={`mx-1 inline-flex min-h-11 min-w-24 max-w-full flex-col items-center justify-center rounded-[10px] border-2 px-3 py-1 align-middle font-medium leading-snug transition-colors disabled:!opacity-100 ${
            card
              ? "border-blue-700 bg-ice/60 text-blue-800"
              : chosenElement
                ? "border-dashed border-blue-700 bg-ice/40 hover:bg-ice"
                : "border-dashed border-slate-400 bg-white"
          }`}
        >
          {card?.body}
          {card?.image_url && <Image src={card.image_url} height={150} width={150} alt={card.body} className="h-auto max-w-32 rounded-md" />}
        </button>
      );
    });
  };

  if (!currentQuestion || !body) {
    return null;
  }

  return (
    <TaskViewWrapper widgetId={widgetId} showQuestionBody={false}>
      <div className="whitespace-pre-wrap text-lg leading-[2.6] text-slate-900 sm:text-xl sm:leading-[2.6]">{renderContent()}</div>

      <div className="mt-6 rounded-xl bg-slate-100 p-4">
        <p className="text-sm font-medium text-slate-600" aria-live="polite">
          {chosenElement
            ? t("cardPicked", { text: options.find((opt) => opt.id === chosenElement)?.body || t("image") })
            : availableCards.length > 0
              ? t("cardsHint")
              : t("cardsUsed")}
        </p>
        {availableCards.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2.5">
            {availableCards.map((option) => {
              const isChosen = chosenElement === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isChosen}
                  onClick={() => setChosenElement(isChosen ? null : option.id!)}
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

      <TaskFooter
        result={result}
        error={error}
        busy={submitting || loading}
        disabled={cellToCardMap.size === 0}
        onSubmit={async () => {
              if (cellToCardMap.size === 0 || !currentQuestion?.id) {
                return;
              }

              setSubmitting(true);
              // Преобразуем Map в объект: cell_index -> option_id (строки)
              const placements: Record<string, string> = {};
              cellToCardMap.forEach((optionId, cellId) => {
                placements[cellId] = optionId.toString();
              });
              const answer = { placements };

              const response = await submit(currentQuestion.id, answer);

              if (response) {
                setResult(response);
              }

              setSubmitting(false);
            }}
      />
    </TaskViewWrapper>
  );
}
