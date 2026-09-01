"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useQuestions } from "@/app/hooks/useQuestions";
import { useAttempt } from "@/app/hooks/useAttempt";
import TaskViewWrapper from "./TaskViewWrapper";
import { useTranslations } from "next-intl";
import { PiX } from "react-icons/pi";
import TaskFooter from "./TaskFooter";

type SortViewProps = {
  widgetId: number;
};

// Fisher-Yates shuffle with seed
function shuffleArrayWithSeed<T>(array: T[], seed: number): T[] {
  const shuffled = [...array];
  let currentSeed = seed;
  for (let i = shuffled.length - 1; i > 0; i--) {
    currentSeed = (currentSeed * 9301 + 49297) % 233280;
    const j = Math.floor((currentSeed / 233280) * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export default function SortView({ widgetId }: SortViewProps) {
  const t = useTranslations("taskView");
  const { questions } = useQuestions(widgetId);
  const { loading, error, submit } = useAttempt(widgetId);
  const [assignments, setAssignments] = useState<Record<string, string>>({});
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null);
  const [shuffleSeed] = useState(() => Math.random());
  const [result, setResult] = useState<{
    is_correct: boolean;
    points_earned: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const questionsArray = questions;
  const currentQuestion = questionsArray.length > 0 ? questionsArray[0] : null;
  const options = currentQuestion?.options || [];
  const data = currentQuestion?.data as
    | {
        columns?: Array<{ id: string; question: string }>;
      }
    | undefined;
  const columns = data?.columns || [];

  // Group options by column (group)
  const columnsMap = useMemo(() => {
    const map: Record<
      string,
      { id: string; question: string; options: typeof options }
    > = {};
    columns.forEach((col) => {
      map[col.id] = {
        id: col.id,
        question: col.question,
        options: [],
      };
    });
    options.forEach((opt) => {
      if (opt.group && map[opt.group]) {
        map[opt.group].options.push(opt);
      }
    });
    return map;
  }, [columns, options]);

  // Collect all cards (options) from all columns
  const allCards = useMemo(() => {
    const cards = options
      .filter((opt) => opt.id !== undefined)
      .map((opt) => ({
        id: opt.id!,
        text: opt.body,
        imageUrl: opt.image_url,
        originalColumnId: opt.group || "",
      }));
    return shuffleArrayWithSeed(cards, shuffleSeed);
  }, [options, shuffleSeed]);

  // Get cards assigned to each column
  const getCardsInColumn = (columnId: string) => {
    return allCards.filter(
      (card) => assignments[card.id.toString()] === columnId,
    );
  };

  const handleCardClick = (cardId: number) => {
    setSelectedCardId(selectedCardId === cardId ? null : cardId);
  };

  const handleColumnSelect = (columnId: string) => {
    if (selectedCardId !== null) {
      const newAssignments = {
        ...assignments,
        [selectedCardId.toString()]: columnId,
      };
      setAssignments(newAssignments);
      setSelectedCardId(null);
      setResult(null);
    }
  };

  const handleRemoveAssignment = (cardId: number) => {
    const newAssignments = { ...assignments };
    delete newAssignments[cardId.toString()];
    setAssignments(newAssignments);
    setResult(null);
  };

  if (!currentQuestion || columns.length === 0) {
    return null;
  }

  const freeCards = allCards.filter((card) => !(card.id.toString() in assignments));
  const selectedCard = allCards.find((card) => card.id === selectedCardId);

  return (
    <TaskViewWrapper widgetId={widgetId}>
      <div className="rounded-xl bg-slate-100 p-4">
        <p className="text-sm font-medium text-slate-600" aria-live="polite">
          {selectedCard
            ? t("cardPicked", { text: selectedCard.text || t("image") })
            : freeCards.length > 0
              ? t("cardsHint")
              : t("cardsUsed")}
        </p>
        {freeCards.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2.5">
            {freeCards.map((card) => {
              const isSelected = selectedCardId === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleCardClick(card.id)}
                  className={`flex min-h-11 max-w-full items-center gap-2.5 rounded-[10px] border-2 px-4 py-1.5 text-left text-lg font-medium leading-snug transition-colors ${
                    isSelected ? "border-blue-700 bg-blue-700 text-white" : "border-slate-300 bg-white text-slate-900 hover:border-blue-700"
                  }`}
                >
                  {card.imageUrl && (
                    <span className="relative size-12 shrink-0">
                      <Image src={card.imageUrl} alt="" fill className="rounded-md object-cover" unoptimized />
                    </span>
                  )}
                  <span className="wrap-anywhere">{card.text || t("empty")}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-4 grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))" }}>
        {columns.map((col, index) => {
          const title = columnsMap[col.id]?.question || t("column", { n: index + 1 });
          const canDrop = selectedCardId !== null;
          return (
            <div
              key={col.id}
              className={`relative min-h-40 rounded-xl border-2 p-4 transition-colors ${
                canDrop ? "border-dashed border-blue-700 bg-ice/40 hover:bg-ice" : "border-slate-200 bg-white"
              }`}
            >
              <h4 className="text-lg font-semibold leading-snug wrap-anywhere">{title}</h4>
              <ul className="mt-3 space-y-2">
                {getCardsInColumn(col.id).map((card) => (
                  <li key={card.id} className="flex items-center gap-2.5 rounded-[10px] bg-ice py-1 pl-3 pr-1 text-blue-900">
                    {card.imageUrl && (
                      <span className="relative size-10 shrink-0">
                        <Image src={card.imageUrl} alt="" fill className="rounded-md object-cover" unoptimized />
                      </span>
                    )}
                    <span className="min-w-0 flex-1 text-base font-medium leading-snug wrap-anywhere sm:text-lg">{card.text || t("empty")}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveAssignment(card.id)}
                      aria-label={t("returnCard", { text: card.text })}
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
                  onClick={() => handleColumnSelect(col.id)}
                  aria-label={`${t("dropHere")}: ${title}`}
                  className="absolute inset-0 rounded-xl"
                />
              )}
            </div>
          );
        })}
      </div>

      <TaskFooter
        result={result}
        error={error}
        busy={submitting || loading}
        disabled={Object.keys(assignments).length === 0}
        onSubmit={async () => {
              if (
                Object.keys(assignments).length === 0 ||
                !currentQuestion?.id
              ) {
                return;
              }

              setSubmitting(true);
              // Преобразуем assignments: card_id (option.id) -> column_id (group)
              const answer = { assignments };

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
