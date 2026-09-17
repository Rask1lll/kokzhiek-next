"use client";

import { QuestionField } from "../editorUi";
import { useEffect, useCallback, useRef, useState } from "react";
import { useQuestions } from "@/app/hooks/useQuestions";
import { Question } from "@/app/types/question";
import { useTranslations } from "next-intl";

type OpenAnswerProps = {
  widgetId: number;
};

export default function OpenAnswer({ widgetId }: OpenAnswerProps) {
  const t = useTranslations("taskEditor");
  const { questions, loading, update } = useQuestions(widgetId);

  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(
    Array.isArray(questions) && questions.length > 0 ? questions[0] : null
  );

  useEffect(() => {
    if (Array.isArray(questions) && questions.length > 0) {
      const firstQuestion = questions[0];
      if (!currentQuestion || currentQuestion.id !== firstQuestion.id) {
        setTimeout(() => {
          setCurrentQuestion(firstQuestion);
        }, 0);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions]);

  const bodyDebounceRef = useRef<NodeJS.Timeout | null>(null);
  const answerDebounceRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const bodyTimer = bodyDebounceRef.current;
    const answerTimer = answerDebounceRef.current;
    return () => {
      if (bodyTimer) clearTimeout(bodyTimer);
      if (answerTimer) clearTimeout(answerTimer);
    };
  }, []);

  const hasCorrectAnswer =
    (currentQuestion?.data as { has_correct_answer?: boolean })
      ?.has_correct_answer ?? false;

  const correctAnswerBody = currentQuestion?.options?.[0]?.body ?? "";

  const updateQuestionBody = useCallback(
    (body: string) => {
      if (!currentQuestion?.id) return;

      setCurrentQuestion((prev) => (prev ? { ...prev, body } : prev));

      if (bodyDebounceRef.current) clearTimeout(bodyDebounceRef.current);

      const questionId = currentQuestion.id;
      bodyDebounceRef.current = setTimeout(() => {
        if (!questionId) return;
        update(questionId, { body: body ?? "" });
      }, 500);
    },
    [currentQuestion, update]
  );

  const toggleHasCorrectAnswer = useCallback(
    async (checked: boolean) => {
      if (!currentQuestion?.id) return;

      const newData = {
        ...(currentQuestion.data as object),
        has_correct_answer: checked,
      };

      if (checked) {
        // Create an option for the correct answer
        const newOptions = [
          {
            body: "",
            image_url: null,
            is_correct: true,
            match_id: null,
            group: null,
            order: 0,
          },
        ];
        const updated = await update(currentQuestion.id, {
          data: newData,
          options: newOptions,
        });
        if (updated) setCurrentQuestion(updated);
      } else {
        // Remove all options
        const updated = await update(currentQuestion.id, {
          data: newData,
          options: [],
        });
        if (updated) setCurrentQuestion(updated);
      }
    },
    [currentQuestion, update]
  );

  const updateCorrectAnswer = useCallback(
    (answer: string) => {
      if (!currentQuestion?.id) return;

      // Update UI immediately
      const newOptions = (currentQuestion.options || []).map((opt, idx) =>
        idx === 0 ? { ...opt, body: answer } : opt
      );
      setCurrentQuestion((prev) =>
        prev ? { ...prev, options: newOptions } : prev
      );

      if (answerDebounceRef.current) clearTimeout(answerDebounceRef.current);

      const questionId = currentQuestion.id;
      answerDebounceRef.current = setTimeout(() => {
        if (!questionId) return;
        const serverOptions = (currentQuestion.options || []).map((opt, idx) =>
          idx === 0 ? { ...opt, body: answer.trim() || " " } : opt
        );
        update(questionId, { options: serverOptions });
      }, 500);
    },
    [currentQuestion, update]
  );

  if (loading) {
    return (
      <div role="status" aria-label={t("loading")} className="h-40 w-full animate-pulse rounded-xl bg-slate-200" />
    );
  }

  if (!currentQuestion) {
    return (
      <div className="rounded-xl bg-sun/25 p-4 text-[15px]">
        {t("loadError")}
      </div>
    );
  }

  return (
    <div className="w-full space-y-4">
      <QuestionField value={currentQuestion.body || ""} onChange={updateQuestionBody} />

      {/* Toggle: has correct answer */}
      <label className="flex items-center gap-3 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={hasCorrectAnswer}
          onChange={(e) => toggleHasCorrectAnswer(e.target.checked)}
          className="mx-1.5 size-5 cursor-pointer accent-blue-700"
        />
        <span className="text-base text-slate-800">
          {t("hasCorrectAnswer")}
        </span>
      </label>

      {/* Correct answer textarea (only when toggle is on) */}
      {hasCorrectAnswer && (
        <div className="space-y-2">
          <span className="text-sm font-medium text-slate-700">
            {t("correctAnswerLabel")}
          </span>
          <textarea
            spellCheck
            value={correctAnswerBody}
            onChange={(e) => updateCorrectAnswer(e.target.value)}
            placeholder={t("openAnswerPlaceholder")}
            className="min-h-28 w-full rounded-[10px] border border-slate-300 bg-white px-3.5 py-3 text-base leading-relaxed outline-none transition-[border-color,box-shadow] placeholder:text-slate-500 focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20 resize-y"
          />
        </div>
      )}
    </div>
  );
}
