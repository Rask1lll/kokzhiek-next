"use client";

import { Fragment, useEffect, useState } from "react";
import Image from "next/image";
import { useQuestions } from "@/app/hooks/useQuestions";
import { useAttempt } from "@/app/hooks/useAttempt";
import TaskViewWrapper from "./TaskViewWrapper";
import { useTranslations } from "next-intl";
import TaskFooter from "./TaskFooter";

type SentenceOrderViewProps = {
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

export default function SentenceOrderView({
  widgetId,
}: SentenceOrderViewProps) {
  const t = useTranslations("taskView");
  const { questions } = useQuestions(widgetId);
  const { loading, error, submit } = useAttempt(widgetId);
  const [shuffleSeed] = useState(() => Math.random());
  const [result, setResult] = useState<{
    is_correct: boolean;
    points_earned: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [draggedId, setDraggedId] = useState<number | null>(null);
  const [draggedFrom, setDraggedFrom] = useState<
    "available" | "sentence" | null
  >(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const questionsArray = questions;
  const currentQuestion = questionsArray.length > 0 ? questionsArray[0] : null;
  const options = currentQuestion?.options || [];

  // Get all option IDs sorted by order (correct order)
  const allOptionIds = options
    .filter((opt) => opt.id !== undefined)
    .map((opt) => opt.id!)
    .sort(
      (a, b) =>
        (options.find((o) => o.id === a)?.order || 0) -
        (options.find((o) => o.id === b)?.order || 0),
    );

  // Shuffled available words (not yet placed in sentence)
  const [availableWords, setAvailableWords] = useState<number[]>(() => {
    return shuffleArrayWithSeed([...allOptionIds], shuffleSeed);
  });

  // Words placed in sentence area (in order)
  const [sentenceWords, setSentenceWords] = useState<number[]>([]);

  // Update when options change
  useEffect(() => {
    if (
      options.length > 0 &&
      availableWords.length === 0 &&
      sentenceWords.length === 0
    ) {
      const optionIds = options
        .filter((opt) => opt.id !== undefined)
        .map((opt) => opt.id!)
        .sort(
          (a, b) =>
            (options.find((o) => o.id === a)?.order || 0) -
            (options.find((o) => o.id === b)?.order || 0),
        );
      if (optionIds.length > 0) {
        setAvailableWords(shuffleArrayWithSeed([...optionIds], shuffleSeed));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.length, shuffleSeed]);

  const getOptionById = (id: number) => {
    return options.find((opt) => opt.id === id);
  };

  const handleDragStart = (
    optionId: number,
    from: "available" | "sentence",
  ) => {
    setDraggedId(optionId);
    setDraggedFrom(from);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDraggedFrom(null);
    setDragOverIndex(null);
  };

  const handleDragOver = (e: React.DragEvent, index?: number) => {
    e.preventDefault();
    if (index !== undefined) {
      setDragOverIndex(index);
    }
  };

  const handleDrop = (e: React.DragEvent, targetIndex?: number) => {
    e.preventDefault();
    e.stopPropagation();
    if (draggedId === null || draggedFrom === null) return;

    if (draggedFrom === "available") {
      // Moving from available to sentence
      setAvailableWords((prev) => prev.filter((id) => id !== draggedId));
      if (targetIndex !== undefined) {
        // Insert at specific position
        setSentenceWords((prev) => {
          const newSentence = [...prev];
          newSentence.splice(targetIndex, 0, draggedId);
          return newSentence;
        });
      } else {
        // Add to end
        setSentenceWords((prev) => [...prev, draggedId]);
      }
    } else if (draggedFrom === "sentence") {
      // Moving within sentence or back to available
      const sourceIndex = sentenceWords.indexOf(draggedId);
      if (sourceIndex === -1) return;

      if (targetIndex !== undefined && targetIndex !== sourceIndex) {
        // Reordering within sentence
        setSentenceWords((prev) => {
          const newSentence = [...prev];
          newSentence.splice(sourceIndex, 1);
          const insertIndex =
            targetIndex > sourceIndex ? targetIndex - 1 : targetIndex;
          newSentence.splice(insertIndex, 0, draggedId);
          return newSentence;
        });
      } else {
        // Moving back to available
        setSentenceWords((prev) => prev.filter((id) => id !== draggedId));
        setAvailableWords((prev) => [...prev, draggedId]);
      }
    }

    setResult(null);
    handleDragEnd();
  };

  const handleWordClick = (
    optionId: number,
    from: "available" | "sentence",
  ) => {
    if (from === "available") {
      // Move from available to sentence
      setAvailableWords((prev) => prev.filter((id) => id !== optionId));
      setSentenceWords((prev) => [...prev, optionId]);
    } else {
      // Move from sentence back to available
      setSentenceWords((prev) => prev.filter((id) => id !== optionId));
      setAvailableWords((prev) => [...prev, optionId]);
    }
    setResult(null);
  };

  const renderWord = (
    optionId: number,
    isDragging: boolean,
    isDragOver: boolean = false,
  ) => {
    const option = getOptionById(optionId);
    if (!option) return null;

    const isPlaced = sentenceWords.includes(optionId);
    return (
      <button
        type="button"
        draggable
        onDragStart={() => handleDragStart(optionId, isPlaced ? "sentence" : "available")}
        onDragEnd={handleDragEnd}
        onDragOver={(e) => e.preventDefault()}
        onClick={() => handleWordClick(optionId, isPlaced ? "sentence" : "available")}
        className={`flex min-h-12 max-w-full select-none items-center gap-3 rounded-xl border-2 px-4 py-2 text-left transition-[background-color,border-color,opacity] ${
          isDragging ? "opacity-50" : ""
        } ${isDragOver ? "ring-3 ring-blue-700/30" : ""} ${
          isPlaced ? "w-full border-blue-700 bg-ice/60 text-blue-900" : "border-slate-300 bg-white text-slate-900 hover:border-blue-700"
        }`}
      >
        {isPlaced && <span className="text-base font-bold text-blue-700">{sentenceWords.indexOf(optionId) + 1}</span>}
        {option.image_url && (
          <span className="relative size-14 shrink-0">
            <Image src={option.image_url} alt={option.body || ""} fill className="rounded-md object-cover" unoptimized />
          </span>
        )}
        <span className="text-lg font-medium leading-snug wrap-anywhere">{option.body || t("empty")}</span>
      </button>
    );
  };

  if (!currentQuestion || options.length === 0) {
    return null;
  }

  return (
    <TaskViewWrapper widgetId={widgetId}>
      <div
        className={`flex min-h-24 flex-col justify-center gap-2 rounded-xl border-2 border-dashed p-3 transition-colors ${
          draggedId !== null ? "border-blue-700 bg-ice/40" : "border-slate-300 bg-slate-50"
        }`}
        onDragOver={(e) => handleDragOver(e)}
        onDrop={(e) => handleDrop(e)}
      >
        {sentenceWords.length === 0 ? (
          <p className="px-4 text-center text-base text-slate-600">{t("sentenceHint")}</p>
        ) : (
          sentenceWords.map((optionId, index) => (
            <div key={optionId} onDragOver={(e) => handleDragOver(e, index)} onDrop={(e) => handleDrop(e, index)}>
              {renderWord(optionId, draggedId === optionId, dragOverIndex === index)}
            </div>
          ))
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2.5">
        {availableWords.map((optionId) => (
          <Fragment key={optionId}>{renderWord(optionId, draggedId === optionId, false)}</Fragment>
        ))}
      </div>
      <TaskFooter
        result={result}
        error={error}
        busy={submitting || loading}
        disabled={sentenceWords.length === 0}
        onSubmit={async () => {
              if (sentenceWords.length === 0 || !currentQuestion?.id) {
                return;
              }

              setSubmitting(true);
              const order = sentenceWords.map((id) => id.toString());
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
