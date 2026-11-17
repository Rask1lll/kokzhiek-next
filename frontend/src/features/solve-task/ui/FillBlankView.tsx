"use client";

import { useEffect, useRef, useState } from "react";
import { splitTemplate } from "@/entities/question";
import { TaskFooter } from "./TaskFooter";
import { taskView } from "./TaskView";

/** Поле растёт вместе с ответом и переносится по строкам как обычный текст, input так не умеет */
function InlineBlankInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  const isComposing = useRef(false);

  useEffect(() => {
    if (ref.current && ref.current.textContent !== value) ref.current.textContent = value;
  }, [value]);

  const emit = () => {
    if (!isComposing.current) onChange(ref.current?.textContent || "");
  };

  return (
    <span
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      spellCheck
      onInput={emit}
      onCompositionStart={() => {
        isComposing.current = true;
      }}
      onCompositionEnd={() => {
        isComposing.current = false;
        emit();
      }}
      onKeyDown={(e) => {
        if (e.key !== "Tab" || e.shiftKey) return;
        e.preventDefault();
        document.execCommand("insertText", false, "\u00A0".repeat(4));
      }}
      data-placeholder="..."
      role="textbox"
      className="mx-1 inline-block min-w-24 rounded-md border-b-2 border-blue-700 bg-ice/60 px-2 text-center font-medium leading-normal text-blue-800 outline-none transition-colors empty:before:text-slate-400 empty:before:content-[attr(data-placeholder)] focus:bg-ice focus:ring-3 focus:ring-blue-700/20"
    />
  );
}

export const FillBlankView = taskView(
  function FillBlank({ question, attempt }) {
    const [answers, setAnswers] = useState<Record<string, string>>({});
    const title = question.data?.question as string | undefined;
    // В старых заданиях пропуски записаны объектами, в новых просто id
    const blanks = ((question.data?.blanks as (string | { id: string })[]) ?? []).map((blank) =>
      typeof blank === "string" ? blank : blank.id
    );

    const setAnswer = (id: string, value: string) => {
      setAnswers((prev) => ({ ...prev, [id]: value }));
      attempt.reset();
    };

    return (
      <>
        {title && <div className="mb-4 text-lg font-semibold leading-snug text-slate-900 sm:text-xl">{title}</div>}
        <div className="text-lg sm:text-xl leading-loose text-slate-900 whitespace-pre-wrap">
          {splitTemplate(question.body).map(({ text, key }, index) =>
            key && blanks.includes(key) ? (
              <InlineBlankInput key={index} value={answers[key] || ""} onChange={(value) => setAnswer(key, value)} />
            ) : (
              <span key={index}>{text}</span>
            )
          )}
        </div>
        <TaskFooter
          attempt={attempt}
          disabled={Object.keys(answers).length === 0}
          onSubmit={() => attempt.send({ answers })}
        />
      </>
    );
  },
  { ownBody: true, isEmpty: (question) => !question.body }
);
