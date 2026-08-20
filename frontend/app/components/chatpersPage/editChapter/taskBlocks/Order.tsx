"use client";

import Button from "@/app/components/Button/Button";
import { QuestionField } from "../editorUi";
import { useEffect, useCallback, useRef, useState } from "react";
import Image from "next/image";
import { useQuestions } from "@/app/hooks/useQuestions";
import { Question, QuestionOption } from "@/app/types/question";
import { useTranslations } from "next-intl";
import { PiCaretDown, PiCaretUp, PiImage, PiTrash, PiX } from "react-icons/pi";

type OrderProps = {
  widgetId: number;
  questionType?: string;
};

export default function Order({ widgetId, questionType = "order" }: OrderProps) {
  const t = useTranslations("taskEditor");
  const { questions, loading, update, uploadImage, removeImage, create } =
    useQuestions(widgetId);

  // Get first question from array
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(
    Array.isArray(questions) && questions.length > 0 ? questions[0] : null
  );

  const hasCreatedQuestionRef = useRef(false);

  useEffect(() => {
    if (loading) return;

    // Auto-create question if none exists
    if (
      !hasCreatedQuestionRef.current &&
      !loading &&
      Array.isArray(questions) &&
      questions.length === 0
    ) {
      hasCreatedQuestionRef.current = true;
      create({
        type: questionType,
        body: "",
        points: 1,
        options: [],
      }).then((newQuestion) => {
        if (newQuestion) {
          setCurrentQuestion(newQuestion);
        }
      });
      return;
    }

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
  }, [questions, loading, questionType]);

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const optionDebounceTimersRef = useRef<Map<number, NodeJS.Timeout>>(
    new Map()
  );
  const fileInputRefs = useRef<Map<number, HTMLInputElement>>(new Map());

  // Cleanup timers on unmount
  useEffect(() => {
    const debounceTimer = debounceTimerRef.current;
    const optionTimers = optionDebounceTimersRef.current;

    return () => {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
      optionTimers.forEach((timer) => {
        clearTimeout(timer);
      });
      optionTimers.clear();
    };
  }, []);

  // Convert options to sorted array by order
  const answers = (currentQuestion?.options || []).sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );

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

  const addAnswer = useCallback(async () => {
    if (!currentQuestion?.id) return;
    const newOptions = [
      ...(currentQuestion.options || []),
      {
        body: "",
        image_url: null,
        is_correct: false,
        match_id: null,
        group: null,
        order: currentQuestion.options?.length || 0,
      },
    ];

    // Send to server and wait for response to get IDs
    const updated = await update(currentQuestion.id, { options: newOptions });
    if (updated) {
      // Update UI with data from server (includes IDs for new options)
      setCurrentQuestion(updated);
    }
  }, [currentQuestion, update]);

  const removeAnswer = useCallback(
    (optionId: number | undefined) => {
      if (!currentQuestion?.id || !optionId) return;

      const newOptions = (currentQuestion.options || []).filter(
        (opt) => opt.id !== optionId
      );

      // Update order for remaining options
      const reorderedOptions = newOptions.map((opt, idx) => ({
        ...opt,
        order: idx,
      }));

      // Update UI immediately
      setCurrentQuestion((prev) =>
        prev ? { ...prev, options: reorderedOptions } : null
      );

      // Send to server
      update(currentQuestion.id, { options: reorderedOptions });
    },
    [currentQuestion, update]
  );

  const moveAnswer = useCallback(
    (optionId: number | undefined, direction: "up" | "down") => {
      if (!currentQuestion?.id || !optionId) return;

      const options = [...(currentQuestion.options || [])].sort(
        (a, b) => (a.order ?? 0) - (b.order ?? 0)
      );
      const index = options.findIndex((opt) => opt.id === optionId);

      if (
        (direction === "up" && index === 0) ||
        (direction === "down" && index === options.length - 1)
      ) {
        return;
      }

      const swapIndex = direction === "up" ? index - 1 : index + 1;
      [options[index], options[swapIndex]] = [
        options[swapIndex],
        options[index],
      ];

      // Update order for all options
      const reorderedOptions = options.map((opt, idx) => ({
        ...opt,
        order: idx,
      }));

      // Update UI immediately
      setCurrentQuestion((prev) =>
        prev ? { ...prev, options: reorderedOptions } : null
      );

      // Send to server
      update(currentQuestion.id, { options: reorderedOptions });
    },
    [currentQuestion, update]
  );

  const updateAnswer = useCallback(
    (optionId: number | undefined, updates: Partial<QuestionOption>) => {
      if (!currentQuestion?.id || optionId === undefined) return;

      // Update UI immediately
      const newOptions = (currentQuestion.options || []).map((opt) =>
        opt.id === optionId ? { ...opt, ...updates } : opt
      );
      setCurrentQuestion((prev) =>
        prev ? { ...prev, options: newOptions } : prev
      );

      // If updating body, use debounce for server update
      if (updates.body !== undefined) {
        const existingTimer = optionDebounceTimersRef.current.get(optionId);
        if (existingTimer) {
          clearTimeout(existingTimer);
        }

        const questionId = currentQuestion.id;
        const trimmedBody = updates.body?.trim() || "";
        const timer = setTimeout(() => {
          if (!questionId) {
            optionDebounceTimersRef.current.delete(optionId);
            return;
          }
          if (trimmedBody.length === 0) {
            optionDebounceTimersRef.current.delete(optionId);
            return;
          }

          // Use the newOptions we already created for UI, just update the body
          const serverOptions = newOptions.map((opt) =>
            opt.id === optionId ? { ...opt, body: trimmedBody } : opt
          );

          update(questionId, { options: serverOptions });
          optionDebounceTimersRef.current.delete(optionId);
        }, 500);

        optionDebounceTimersRef.current.set(optionId, timer);
        return;
      }

      // For other updates, send immediately
      update(currentQuestion.id, { options: newOptions });
    },
    [currentQuestion, update]
  );

  const handleImageUpload = useCallback(
    async (optionId: number | undefined, file: File) => {
      if (optionId === undefined || !currentQuestion?.id) return;

      const imageUrl = await uploadImage(optionId, file);
      if (imageUrl) {
        // Update currentQuestion with image URL from server
        const updatedOptions = (currentQuestion.options || []).map((opt) =>
          opt.id === optionId ? { ...opt, image_url: imageUrl } : opt
        );
        setCurrentQuestion((prev) =>
          prev ? { ...prev, options: updatedOptions } : prev
        );
      }
    },
    [uploadImage, currentQuestion]
  );

  const handleImageDelete = useCallback(
    async (optionId: number | undefined) => {
      if (optionId === undefined || !currentQuestion?.id) return;

      const success = await removeImage(optionId);
      if (success) {
        // Update currentQuestion - remove image_url
        const updatedOptions = (currentQuestion.options || []).map((opt) =>
          opt.id === optionId ? { ...opt, image_url: null } : opt
        );
        setCurrentQuestion((prev) =>
          prev ? { ...prev, options: updatedOptions } : prev
        );
      }
    },
    [removeImage, currentQuestion]
  );

  // Show loading state while loading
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

      {/* Answers list */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-700">
            {t("correctSequence")}
          </span>
          <Button
            content={t("addAnswer")}
            color="green"
            size="sm"
            onClick={addAnswer}
          />
        </div>

        {answers.length === 0 && (
          <div className="rounded-xl border-2 border-dashed border-slate-300 px-4 py-6 text-center text-[15px] text-slate-600">
            {t("noAnswers")}
          </div>
        )}

        {answers.map((answer, index) => (
          <div
            key={answer.id || index}
            className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-2"
          >
            <div className="flex flex-wrap items-center gap-1">
              {/* Order number */}
              <div className="shrink-0 w-8 h-8 flex items-center justify-center bg-ice text-blue-700 font-bold rounded">
                {index + 1}
              </div>

              {/* Text input */}
              <input
                spellCheck
                type="text"
                value={answer.body || ""}
                onChange={(e) =>
                  updateAnswer(answer.id, { body: e.target.value })
                }
                placeholder={t("answerNumber", { number: index + 1 })}
                className="flex-1 basis-40 h-11 min-w-0 rounded-[10px] border border-slate-300 bg-white px-3.5 text-base outline-none transition-[border-color,box-shadow] placeholder:text-slate-500 focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20"
              />

              {/* Image upload button */}
              <input
                type="file"
                accept="image/*"
                ref={(el) => {
                  if (el && answer.id) {
                    fileInputRefs.current.set(answer.id, el);
                  }
                }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file && answer.id !== undefined) {
                    handleImageUpload(answer.id, file);
                  }
                  if (e.target) {
                    e.target.value = "";
                  }
                }}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => {
                  const input = answer.id
                    ? fileInputRefs.current.get(answer.id)
                    : null;
                  input?.click();
                }}
                className="grid size-9 shrink-0 place-items-center rounded-lg text-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                title={t("addImage")}
              >
                <PiImage className="w-4 h-4" />
              </button>

              {/* Move up */}
              <button
                type="button"
                onClick={() => moveAnswer(answer.id, "up")}
                disabled={index === 0}
                className="grid size-9 shrink-0 place-items-center rounded-lg text-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30"
                title={t("moveUp")}
              >
                <PiCaretUp className="w-4 h-4" />
              </button>

              {/* Move down */}
              <button
                type="button"
                onClick={() => moveAnswer(answer.id, "down")}
                disabled={index === answers.length - 1}
                className="grid size-9 shrink-0 place-items-center rounded-lg text-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30"
                title={t("moveDown")}
              >
                <PiCaretDown className="w-4 h-4" />
              </button>

              {/* Remove answer */}
              <button
                type="button"
                onClick={() => removeAnswer(answer.id)}
                className="grid size-9 shrink-0 place-items-center rounded-lg text-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                title={t("deleteAnswer")}
              >
                <PiX className="w-4 h-4" />
              </button>
            </div>

            {/* Image preview */}
            {answer.image_url && (
              <div className="relative ml-11 mt-1 w-fit">
                <div className="relative size-36 overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <Image
                    src={answer.image_url}
                    alt={answer.body || ""}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (answer.id !== undefined) {
                      handleImageDelete(answer.id);
                    }
                  }}
                  className="absolute -right-2 -top-2 grid size-8 place-items-center rounded-lg border border-slate-300 bg-white text-slate-600 transition-colors hover:border-red-700 hover:text-red-700"
                  title={t("removeImage")}
                >
                  <PiTrash className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
