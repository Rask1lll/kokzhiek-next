"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { useQuestions } from "@/app/hooks/useQuestions";
import { useAttempt } from "@/app/hooks/useAttempt";
import TaskViewWrapper from "./TaskViewWrapper";
import TaskFooter from "./TaskFooter";

// Inline editable span that flows with text and wraps naturally
function InlineBlankInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const isComposing = useRef(false);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (ref.current && ref.current.textContent !== value) {
      ref.current.textContent = value;
    }
  }, [value]);

  const handleInput = () => {
    if (isComposing.current) return;
    onChangeRef.current(ref.current?.textContent || "");
  };

  // Native DOM listener to reliably capture Tab before browser focus logic
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Tab") {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        document.execCommand("insertText", false, "\u00A0\u00A0\u00A0\u00A0");
        onChangeRef.current(el.textContent || "");
      }
    };
    el.addEventListener("keydown", onKeyDown, true);
    return () => el.removeEventListener("keydown", onKeyDown, true);
  }, []);

  return (
    <span
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      spellCheck={true}
      onInput={handleInput}
      onCompositionStart={() => { isComposing.current = true; }}
      onCompositionEnd={() => {
        isComposing.current = false;
        handleInput();
      }}
      data-placeholder={placeholder}
      role="textbox"
      className="mx-1 inline-block min-w-24 rounded-md border-b-2 border-blue-700 bg-ice/60 px-2 text-center font-medium leading-normal text-blue-800 outline-none transition-colors empty:before:text-slate-400 empty:before:content-[attr(data-placeholder)] focus:bg-ice focus:ring-3 focus:ring-blue-700/20"
    />
  );
}

type FillBlankViewProps = {
  widgetId: number;
  onChange?: (value: string) => void;
  onAnswerChange?: (value: unknown) => void;
};

type UserAnswer = {
  answers: Record<string, string>; // blankId -> user input
};

export default function FillBlankView({
  widgetId,
  onChange,
  onAnswerChange,
}: FillBlankViewProps) {
  const { questions } = useQuestions(widgetId);
  const { loading, error, submit } = useAttempt(widgetId);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{
    is_correct: boolean;
    points_earned: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const questionsArray = questions;
  const currentQuestion = questionsArray.length > 0 ? questionsArray[0] : null;
  const body = currentQuestion?.body || "";
  const data = currentQuestion?.data as
    | { blanks?: string[] | Array<{ id: string }>; question?: string }
    | undefined;
  const questionText = data?.question || "";
  // Handle both string[] and object[] formats
  const blanks = useMemo(() => {
    const blanksArray = data?.blanks || [];
    // If it's an array of objects, extract IDs; otherwise use as-is
    if (blanksArray.length > 0 && typeof blanksArray[0] === "object") {
      return (blanksArray as Array<{ id: string }>).map((b) => b.id);
    }
    return blanksArray as string[];
  }, [data?.blanks]);
  const options = useMemo(
    () => currentQuestion?.options || [],
    [currentQuestion?.options]
  );

  const handleInput = (blankId: string, userInput: string) => {
    const newAnswers = { ...answers, [blankId]: userInput };
    setAnswers(newAnswers);
    setResult(null);

    const answer: UserAnswer = { answers: newAnswers };

    if (onAnswerChange) {
      onAnswerChange(answer);
    }

    if (onChange) {
      onChange(JSON.stringify(answer));
    }
  };

  const handleSubmit = async () => {
    if (Object.keys(answers).length === 0 || !currentQuestion?.id) {
      return;
    }

    setSubmitting(true);
    const answer = { answers };

    const response = await submit(currentQuestion.id, answer);

    if (response) {
      setResult(response);
    }

    setSubmitting(false);
  };

  // Render text with inline inputs
  const renderContent = () => {
    const parts = body.split(/(\{\{[^}]+\}\})/g);

    return parts.map((part, index) => {
      const match = part.match(/\{\{([^}]+)\}\}/);
      if (match) {
        const blankId = match[1];
        if (blanks.includes(blankId)) {
          return (
            <InlineBlankInput
              key={index}
              value={answers[blankId] || ""}
              onChange={(val: string) => handleInput(blankId, val)}
              placeholder="..."
            />
          );
        }
      }
      return <span key={index}>{part}</span>;
    });
  };

  if (!currentQuestion || !body) {
    return null;
  }

  return (
    <TaskViewWrapper widgetId={widgetId} showQuestionBody={false}>
      {questionText && (
        <div className="mb-4 text-lg font-semibold leading-snug text-slate-900 sm:text-xl">
          {questionText}
        </div>
      )}
      <div className="text-lg sm:text-xl leading-loose text-slate-900 whitespace-pre-wrap">
        {renderContent()}
      </div>

      <TaskFooter
        result={result}
        error={error}
        busy={submitting || loading}
        disabled={Object.keys(answers).length === 0}
        onSubmit={handleSubmit}
      />
    </TaskViewWrapper>
  );
}
