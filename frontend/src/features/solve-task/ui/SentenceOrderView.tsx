"use client";

import { type DragEvent, Fragment, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { shuffle } from "../lib/shuffle";
import { TaskFooter } from "./TaskFooter";
import { taskView, type TaskViewProps } from "./TaskView";

/** Слова собираются в предложение нажатием или перетаскиванием */
function SentenceOrder({ options, attempt }: TaskViewProps) {
  const t = useTranslations("taskView");
  const [available, setAvailable] = useState(() => shuffle(options.flatMap((option) => option.id ?? [])));
  const [sentence, setSentence] = useState<number[]>([]);
  const [draggedId, setDraggedId] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const endDrag = () => {
    setDraggedId(null);
    setDragOverIndex(null);
  };

  const returnWord = (id: number) => {
    setSentence((prev) => prev.filter((word) => word !== id));
    setAvailable((prev) => [...prev, id]);
  };

  /** Ставит слово перед словом с номером index, раньше оно могло стоять в другом месте */
  const placeWord = (id: number, index: number) => {
    const from = sentence.indexOf(id);
    const rest = sentence.filter((word) => word !== id);
    setSentence(rest.toSpliced(from !== -1 && index > from ? index - 1 : index, 0, id));
    setAvailable((prev) => prev.filter((word) => word !== id));
  };

  const drop = (e: DragEvent, index?: number) => {
    e.preventDefault();
    e.stopPropagation();
    if (draggedId === null) return;
    const from = sentence.indexOf(draggedId);
    // Слово из предложения, брошенное на себя или мимо слов, возвращается к остальным
    if (from !== -1 && (index === undefined || index === from)) returnWord(draggedId);
    else placeWord(draggedId, index ?? sentence.length);
    attempt.reset();
    endDrag();
  };

  const toggleWord = (id: number) => {
    if (sentence.includes(id)) returnWord(id);
    else placeWord(id, sentence.length);
    attempt.reset();
  };

  const renderWord = (optionId: number, isDragOver = false) => {
    const option = options.find((o) => o.id === optionId);
    if (!option) return null;

    const isPlaced = sentence.includes(optionId);
    return (
      <button
        type="button"
        draggable
        onDragStart={() => setDraggedId(optionId)}
        onDragEnd={endDrag}
        onDragOver={(e) => e.preventDefault()}
        onClick={() => toggleWord(optionId)}
        className={`flex min-h-12 max-w-full select-none items-center gap-3 rounded-xl border-2 px-4 py-2 text-left transition-[background-color,border-color,opacity] ${
          draggedId === optionId ? "opacity-50" : ""
        } ${isDragOver ? "ring-3 ring-blue-700/30" : ""} ${
          isPlaced ? "w-full border-blue-700 bg-ice/60 text-blue-900" : "border-slate-300 bg-white text-slate-900 hover:border-blue-700"
        }`}
      >
        {isPlaced && <span className="text-base font-bold text-blue-700">{sentence.indexOf(optionId) + 1}</span>}
        {option.image_url && (
          <span className="relative size-14 shrink-0">
            <Image src={option.image_url} alt={option.body || ""} fill className="rounded-md object-cover" unoptimized />
          </span>
        )}
        <span className="text-lg font-medium leading-snug wrap-anywhere">{option.body || t("empty")}</span>
      </button>
    );
  };

  return (
    <>
      <div
        className={`flex min-h-24 flex-col justify-center gap-2 rounded-xl border-2 border-dashed p-3 transition-colors ${
          draggedId !== null ? "border-blue-700 bg-ice/40" : "border-slate-300 bg-slate-50"
        }`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => drop(e)}
      >
        {sentence.length === 0 ? (
          <p className="px-4 text-center text-base text-slate-600">{t("sentenceHint")}</p>
        ) : (
          sentence.map((optionId, index) => (
            <div key={optionId} onDragOver={() => setDragOverIndex(index)} onDrop={(e) => drop(e, index)}>
              {renderWord(optionId, dragOverIndex === index)}
            </div>
          ))
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2.5">
        {available.map((optionId) => (
          <Fragment key={optionId}>{renderWord(optionId)}</Fragment>
        ))}
      </div>
      <TaskFooter attempt={attempt} disabled={sentence.length === 0} onSubmit={() => attempt.send({ order: sentence.map(String) })} />
    </>
  );
}

export const SentenceOrderView = taskView(SentenceOrder, { isEmpty: (question) => !question.options?.length });
