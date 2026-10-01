"use client";

import { useState, useRef } from "react";
import { useQuestions } from "@/app/hooks/useQuestions";
import { useAttempt } from "@/app/hooks/useAttempt";
import TaskViewWrapper from "./TaskViewWrapper";
import { useTranslations } from "next-intl";
import TaskFooter from "./TaskFooter";

type CrosswordViewProps = {
  widgetId: number;
};

type QuestionItem = {
  id: string;
  question: string;
  answer: string;
  keyLetterIndex: number;
};

export default function CrosswordView({ widgetId }: CrosswordViewProps) {
  const t = useTranslations("taskView");
  const { questions } = useQuestions(widgetId);
  const { loading, error, submit } = useAttempt(widgetId);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const inputRefs = useRef<Map<string, HTMLInputElement>>(new Map());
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
        keyword?: string;
        questions?: QuestionItem[];
      }
    | undefined;

  const questionsList = data?.questions || [];

  const getInputRef = (questionId: string, letterIndex: number) => {
    return `${questionId}-${letterIndex}`;
  };

  const focusNextInput = (
    questionId: string,
    currentLetterIndex: number,
    answerLength: number,
  ) => {
    // Try next cell in same row
    if (currentLetterIndex < answerLength - 1) {
      const nextRef = inputRefs.current.get(
        getInputRef(questionId, currentLetterIndex + 1),
      );
      if (nextRef) {
        nextRef.focus();
        return;
      }
    }

    // Try first cell of next row
    const currentRowIndex = questionsList.findIndex((q) => q.id === questionId);
    if (currentRowIndex < questionsList.length - 1) {
      const nextQuestion = questionsList[currentRowIndex + 1];
      const nextRef = inputRefs.current.get(getInputRef(nextQuestion.id, 0));
      if (nextRef) {
        nextRef.focus();
      }
    }
  };

  const handleInput = (
    questionId: string,
    userAnswer: string,
    letterIndex?: number,
    answerLength?: number,
  ) => {
    const newAnswers = { ...answers, [questionId]: userAnswer.toUpperCase() };
    setAnswers(newAnswers);
    setResult(null);

    // Auto-focus next cell if letter was entered
    if (
      letterIndex !== undefined &&
      answerLength !== undefined &&
      userAnswer[letterIndex]
    ) {
      focusNextInput(questionId, letterIndex, answerLength);
    }
  };

  // Calculate max offset needed for crossword alignment
  const maxKeyLetterIndex = Math.max(
    0,
    ...questionsList.map((q) => q.keyLetterIndex),
  );

  if (!currentQuestion || questionsList.length === 0) {
    return null;
  }

  return (
    <TaskViewWrapper widgetId={widgetId}>
      <div className="space-y-4">
        {/* Crossword grid */}
        <div className="max-w-full overflow-x-auto pb-2">
          {questionsList.map((q, rowIndex) => {
            const userAnswer = answers[q.id] || "";
            const offset = maxKeyLetterIndex - q.keyLetterIndex;
            const answerLength = q.answer ? q.answer.length : 0;

            return (
              <div key={q.id} className="mb-1 flex w-max items-center gap-1">
                <span className="mr-2 w-6 text-right text-base font-semibold text-slate-500">
                  {rowIndex + 1}.
                </span>

                {/* Empty cells for offset */}
                {Array.from({ length: offset }).map((_, i) => (
                  <div
                    key={`empty-${i}`}
                    className="size-9 sm:size-11"
                  />
                ))}

                {/* Letter cells */}
                {Array.from({ length: answerLength }).map((_, letterIndex) => {
                  const isKeyLetter = letterIndex === q.keyLetterIndex;
                  const letter = userAnswer[letterIndex] || "";
                  const refKey = getInputRef(q.id, letterIndex);

                  return (
                    <input
                      spellCheck
                      key={letterIndex}
                      ref={(el) => {
                        if (el) {
                          inputRefs.current.set(refKey, el);
                        } else {
                          inputRefs.current.delete(refKey);
                        }
                      }}
                      type="text"
                      aria-label={t("cell", { row: rowIndex + 1, n: letterIndex + 1 })}
                      maxLength={1}
                      value={letter}
                      onChange={(e) => {
                        const chars = userAnswer
                          .padEnd(answerLength, " ")
                          .split("");
                        chars[letterIndex] = e.target.value.toUpperCase();
                        const newAnswer = chars.join("").trimEnd();
                        handleInput(q.id, newAnswer, letterIndex, answerLength);
                      }}
                      onKeyDown={(e) => {
                        // Handle backspace - go to previous cell
                        if (
                          e.key === "Backspace" &&
                          !letter &&
                          letterIndex > 0
                        ) {
                          const prevRef = inputRefs.current.get(
                            getInputRef(q.id, letterIndex - 1),
                          );
                          if (prevRef) {
                            prevRef.focus();
                          }
                        }
                        // Handle arrow keys
                        if (
                          e.key === "ArrowRight" &&
                          letterIndex < answerLength - 1
                        ) {
                          const nextRef = inputRefs.current.get(
                            getInputRef(q.id, letterIndex + 1),
                          );
                          if (nextRef) nextRef.focus();
                        }
                        if (e.key === "ArrowLeft" && letterIndex > 0) {
                          const prevRef = inputRefs.current.get(
                            getInputRef(q.id, letterIndex - 1),
                          );
                          if (prevRef) prevRef.focus();
                        }
                      }}
                      className={`size-9 rounded-lg border-2 text-center text-lg font-bold uppercase outline-none transition-colors focus:border-blue-700 focus:ring-3 focus:ring-blue-700/25 sm:size-11 sm:text-xl ${
                        isKeyLetter
                          ? "border-sun bg-sun/30 text-ink"
                          : "border-slate-300 bg-white text-slate-900"
                      }`}
                    />
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Questions */}
        <div className="space-y-2">
          {questionsList.map((q, index) => (
            <div
              key={q.id}
              className="text-lg leading-snug text-slate-900"
            >
              <span className="mr-1 font-semibold text-blue-700">{index + 1}.</span> {q.question}
            </div>
          ))}
        </div>

      <TaskFooter
        result={result}
        error={error}
        busy={submitting || loading}
        disabled={Object.keys(answers).length === 0}
        onSubmit={async () => {
              if (Object.keys(answers).length === 0 || !currentQuestion?.id) {
                return;
              }

              setSubmitting(true);
              // Для crossword нужно использовать match_id из options
              // Создаем маппинг question.id -> match_id из options
              const matchIdMap: Record<string, string> = {};
              questionsList.forEach((q) => {
                const option = options.find(
                  (opt) => opt.match_id === q.id || opt.body === q.answer,
                );
                if (option?.match_id) {
                  matchIdMap[q.id] = option.match_id;
                } else {
                  // Если match_id не найден, используем question.id как есть
                  matchIdMap[q.id] = q.id;
                }
              });

              // Преобразуем answers: question.id -> match_id
              const formattedAnswers: Record<string, string> = {};
              Object.entries(answers).forEach(([questionId, answer]) => {
                const matchId = matchIdMap[questionId] || questionId;
                formattedAnswers[matchId] = answer;
              });

              const answer = { answers: formattedAnswers };

              const response = await submit(currentQuestion.id, answer);

              if (response) {
                setResult(response);
              }

              setSubmitting(false);
            }}
      />
      </div>
    </TaskViewWrapper>
  );
}
