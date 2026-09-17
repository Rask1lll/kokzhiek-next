"use client";

import Button from "@/app/components/Button/Button";
import { QuestionField } from "../editorUi";
import { useEffect, useCallback, useRef, useState } from "react";
import { useQuestions } from "@/app/hooks/useQuestions";
import { Question, QuestionOption } from "@/app/types/question";
import { useTranslations } from "next-intl";

type FillBlankProps = {
  widgetId: number;
};

export default function FillBlank({ widgetId }: FillBlankProps) {
  const t = useTranslations("taskEditor");
  const { questions, loading, update } = useQuestions(widgetId);

  // Get first question from array
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(
    Array.isArray(questions) && questions.length > 0 ? questions[0] : null
  );

  useEffect(() => {
    if (Array.isArray(questions) && questions.length > 0) {
      const firstQuestion = questions[0];
      // Only update if question ID changed
      if (!currentQuestion || currentQuestion.id !== firstQuestion.id) {
        setTimeout(() => {
          setCurrentQuestion(firstQuestion);
        }, 0);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions]);

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const questionDebounceRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup timers on unmount
  useEffect(() => {
    const debounceTimer = debounceTimerRef.current;
    const questionTimer = questionDebounceRef.current;
    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      if (questionTimer) clearTimeout(questionTimer);
    };
  }, []);

  const updateQuestionBody = useCallback(
    (body: string) => {
      if (!currentQuestion?.id) return;

      // Update UI immediately
      setCurrentQuestion((prev) => (prev ? { ...prev, body } : prev));

      // Clear existing timer
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      // Debounce server update
      const questionId = currentQuestion.id;
      debounceTimerRef.current = setTimeout(() => {
        if (!questionId) return;
        const trimmedBody = body.trim();
        if (trimmedBody.length === 0) return;

        update(questionId, { body: trimmedBody });
      }, 500);
    },
    [currentQuestion, update]
  );

  const questionText =
    (currentQuestion?.data as Record<string, unknown> | undefined)?.question as
      | string
      | undefined;

  const updateQuestion = useCallback(
    (question: string) => {
      if (!currentQuestion?.id) return;

      setCurrentQuestion((prev) =>
        prev
          ? { ...prev, data: { ...(prev.data as object), question } }
          : prev
      );

      if (questionDebounceRef.current) clearTimeout(questionDebounceRef.current);

      const questionId = currentQuestion.id;
      questionDebounceRef.current = setTimeout(() => {
        update(questionId, {
          data: { ...(currentQuestion.data as object), question },
        });
      }, 500);
    },
    [currentQuestion, update]
  );

  const insertBlank = useCallback(async () => {
    if (!currentQuestion?.id) return;

    const blanks = (currentQuestion.data?.blanks as string[]) || [];
    const blankId = `blank${blanks.length + 1}`;
    const placeholder = `{{${blankId}}}`;
    const newBody = (currentQuestion.body || "") + placeholder;
    const newBlanks = [...blanks, blankId];

    const newOptions = [
      ...(currentQuestion.options || []),
      {
        body: "",
        image_url: null,
        is_correct: true,
        match_id: blankId,
        group: null,
        order: currentQuestion.options?.length || 0,
      },
    ];
    console.log(
      "New options with match_id:",
      newOptions.map((opt) => ({ body: opt.body, match_id: opt.match_id }))
    );

    // Send to server and wait for response
    const payload = {
      options: newOptions,
      body: newBody,
      data: { blanks: newBlanks },
    };

    const updated = await update(currentQuestion.id, payload);
    if (updated) {
      // Update UI with data from server
      setCurrentQuestion(updated);
    }
  }, [currentQuestion, update]);

  const updateBlankAnswer = useCallback(
    async (blankId: string, answer: string) => {
      if (!currentQuestion?.id) return;

      const existingOption = (currentQuestion.options || []).find(
        (opt) => opt.match_id === blankId
      );

      let newOptions: QuestionOption[];
      if (existingOption) {
        // Update existing option - optimistic update
        newOptions = (currentQuestion.options || []).map((opt) =>
          opt.match_id === blankId ? { ...opt, body: answer.trim() } : opt
        );

        // Update UI immediately
        setCurrentQuestion((prev) =>
          prev ? { ...prev, options: newOptions } : prev
        );

        // Send to server
        update(currentQuestion.id, { options: newOptions });
      } else {
        // Create new option - wait for server response to get ID
        newOptions = [
          ...(currentQuestion.options || []),
          {
            body: answer.trim(),
            image_url: null,
            is_correct: true,
            match_id: blankId,
            group: null,
            order: currentQuestion.options?.length || 0,
          },
        ];

        // Send to server and wait for response to get IDs
        const updated = await update(currentQuestion.id, {
          options: newOptions,
        });
        if (updated) {
          // Update UI with data from server (includes IDs for new options)
          setCurrentQuestion(updated);
        }
      }
    },
    [currentQuestion, update]
  );

  const renderPreview = () => {
    if (!currentQuestion?.body) return null;

    const parts = (currentQuestion.body || "").split(/(\{\{[^}]+\}\})/g);

    return parts.map((part, index) => {
      const match = part.match(/\{\{([^}]+)\}\}/);

      if (match) {
        const blankId = match[1];
        const option = (currentQuestion.options || []).find(
          (opt) => opt.match_id === blankId
        );

        if (option) {
          return (
            <input
              key={index}
              spellCheck
              type="text"
              value={option.body || ""}
              onChange={(e) => updateBlankAnswer(blankId, e.target.value)}
              placeholder={t("answerPlaceholderShort")}
              className="mx-1 inline-block h-10 w-28 rounded-t-lg border-b-2 border-blue-700 bg-ice/60 px-2 text-center text-lg font-semibold text-blue-800 outline-none focus:bg-ice"
            />
          );
        }
      }
      return <span key={index}>{part}</span>;
    });
  };

  // Show loading state while loading
  if (loading) {
    return (
      <div role="status" aria-label={t("loading")} className="h-40 w-full animate-pulse rounded-xl bg-slate-200" />
    );
  }

  if (!currentQuestion) {
    return (
      <div className="rounded-xl bg-sun/25 p-4 text-[15px]">{t("loadError")}</div>
    );
  }

  return (
    <div className="w-full space-y-4">
      <QuestionField value={questionText || ""} onChange={updateQuestion} />

      {/* Text editor */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-700">
            {t("taskLabel")}
          </span>
          <Button
            content={t("insertBlank")}
            color="blue"
            size="sm"
            onClick={insertBlank}
          />
        </div>

        <textarea
          spellCheck={true}
          value={currentQuestion.body || ""}
          onChange={(e) => updateQuestionBody(e.target.value)}
          placeholder={t("insertBlankPlaceholder")}
          className="min-h-24 w-full rounded-[10px] border border-slate-300 bg-white px-3.5 py-3 text-base leading-relaxed outline-none transition-[border-color,box-shadow] placeholder:text-slate-500 focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20 resize-y"
        />
      </div>

      {/* Preview with inputs */}
      {currentQuestion.body && (
        <div className="rounded-xl bg-slate-50 p-4">
          <span className="mb-3 block text-sm font-medium text-slate-700">
            {t("fillCorrectAnswers")}
          </span>
          <div className="whitespace-pre-wrap text-lg leading-loose text-slate-900">
            {renderPreview()}
          </div>
        </div>
      )}
    </div>
  );
}
