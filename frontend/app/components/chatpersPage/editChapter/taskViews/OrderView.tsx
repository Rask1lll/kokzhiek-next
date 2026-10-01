"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useQuestions } from "@/app/hooks/useQuestions";
import { useAttempt } from "@/app/hooks/useAttempt";
import TaskViewWrapper from "./TaskViewWrapper";
import { useTranslations } from "next-intl";
import { buttonClass } from "@/app/components/ui/button";
import TaskFooter from "./TaskFooter";
import { PiCaretDown, PiCaretUp } from "react-icons/pi";

type OrderViewProps = {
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

export default function OrderView({ widgetId }: OrderViewProps) {
  const t = useTranslations("taskView");
  const { questions } = useQuestions(widgetId);
  const { loading, error, submit } = useAttempt(widgetId);
  const [shuffleSeed] = useState(() => Math.random());
  const [result, setResult] = useState<{
    is_correct: boolean;
    points_earned: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const questionsArray = questions;
  const currentQuestion = questionsArray.length > 0 ? questionsArray[0] : null;
  const options = currentQuestion?.options || [];

  // Initialize user order with shuffled option IDs
  const [userOrder, setUserOrder] = useState<number[]>(() => {
    const optionIds = options
      .filter((opt) => opt.id !== undefined)
      .map((opt) => opt.id!)
      .sort(
        (a, b) =>
          (options.find((o) => o.id === a)?.order || 0) -
          (options.find((o) => o.id === b)?.order || 0)
      );
    return shuffleArrayWithSeed(optionIds, shuffleSeed);
  });

  // Update userOrder when options change
  useEffect(() => {
    if (options.length > 0 && userOrder.length === 0) {
      const optionIds = options
        .filter((opt) => opt.id !== undefined)
        .map((opt) => opt.id!)
        .sort(
          (a, b) =>
            (options.find((o) => o.id === a)?.order || 0) -
            (options.find((o) => o.id === b)?.order || 0)
        );
      if (optionIds.length > 0) {
        setUserOrder(shuffleArrayWithSeed(optionIds, shuffleSeed));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.length, shuffleSeed]);

  const moveItem = (index: number, direction: "up" | "down") => {
    if (
      (direction === "up" && index === 0) ||
      (direction === "down" && index === userOrder.length - 1)
    ) {
      return;
    }

    const newOrder = [...userOrder];
    const swapIndex = direction === "up" ? index - 1 : index + 1;
    [newOrder[index], newOrder[swapIndex]] = [
      newOrder[swapIndex],
      newOrder[index],
    ];
    setUserOrder(newOrder);
    setResult(null);
  };

  // Get option by id
  const getOptionById = (id: number) => {
    return options.find((opt) => opt.id === id);
  };

  if (!currentQuestion || options.length === 0) {
    return null;
  }

  return (
    <TaskViewWrapper widgetId={widgetId}>
      <p className="text-sm font-medium text-slate-600">{t("orderHint")}</p>
      <ol className="mt-3 space-y-2.5">
        {userOrder.map((optionId, index) => {
          const option = getOptionById(optionId);
          if (!option) return null;

          return (
            <li key={optionId} className="flex items-center gap-3.5 rounded-xl border-2 border-slate-200 bg-white p-2.5 pl-3.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-ice text-base font-bold text-blue-800">{index + 1}</span>
              {option.image_url && (
                <span className="relative size-14 shrink-0">
                  <Image src={option.image_url} alt={option.body || ""} fill className="rounded-md object-cover" unoptimized />
                </span>
              )}
              <span className="min-w-0 flex-1 text-lg font-medium leading-snug wrap-anywhere">{option.body || t("empty")}</span>
              <span className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => moveItem(index, "up")}
                  disabled={index === 0}
                  aria-label={`${t("up")}: ${option.body}`}
                  title={t("up")}
                  className={buttonClass("secondary", "icon", "!size-10")}
                >
                  <PiCaretUp />
                </button>
                <button
                  type="button"
                  onClick={() => moveItem(index, "down")}
                  disabled={index === userOrder.length - 1}
                  aria-label={`${t("down")}: ${option.body}`}
                  title={t("down")}
                  className={buttonClass("secondary", "icon", "!size-10")}
                >
                  <PiCaretDown />
                </button>
              </span>
            </li>
          );
        })}
      </ol>
      <TaskFooter
        result={result}
        error={error}
        busy={submitting || loading}
        disabled={userOrder.length === 0}
        onSubmit={async () => {
              if (userOrder.length === 0 || !currentQuestion?.id) {
                return;
              }

              setSubmitting(true);
              // Преобразуем массив id в массив строк
              const order = userOrder.map((id) => id.toString());
              const answer = { order };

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
