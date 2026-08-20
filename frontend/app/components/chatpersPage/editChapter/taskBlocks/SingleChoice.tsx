"use client";

import Button from "@/app/components/Button/Button";
import { QuestionField } from "../editorUi";
import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import Image from "next/image";
import { useQuestions } from "@/app/hooks/useQuestions";
import { Question, QuestionOption } from "@/app/types/question";
import { useTranslations } from "next-intl";
import { PiCaretDown, PiCaretUp, PiImage, PiTrash, PiX } from "react-icons/pi";

type SingleChoiceProps = {
  widgetId: number;
};

export default function SingleChoice({ widgetId }: SingleChoiceProps) {
  const t = useTranslations("taskEditor");
  const { questions, loading, update, uploadImage, removeImage } =
    useQuestions(widgetId);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const hasCreatedQuestionRef = useRef(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const optionDebounceTimersRef = useRef<Map<number, NodeJS.Timeout>>(
    new Map()
  );
  const fileInputRefs = useRef<Map<number, HTMLInputElement>>(new Map());
  // const [imgSize, setImgSize] = useState<number>(40);

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (!currentQuestion) setCurrentQuestion(questions[0]);
    }, 0);
    return () => clearTimeout(timeout);
  }, [questions]);

  // Initialize or update current question from questions array
  useEffect(() => {
    if (loading) return;

    // If we have questions, use the first one
    if (
      currentQuestion &&
      currentQuestion.options &&
      currentQuestion.options.length > 0
    ) {
      const firstQuestion = currentQuestion;
      // Only update if the question changed (different ID or more complete data)
      if (
        !currentQuestion ||
        currentQuestion.id !== firstQuestion.id ||
        (firstQuestion.options && !currentQuestion.options) ||
        (firstQuestion.body && !currentQuestion.body)
      ) {
        // Use setTimeout to set state asynchronously
        const timer = setTimeout(() => {
          setCurrentQuestion(firstQuestion);
        }, 0);
        return () => clearTimeout(timer);
      }
      return;
    }

    if (!hasCreatedQuestionRef.current && !currentQuestion) {
      hasCreatedQuestionRef.current = true;
    }
  }, [loading, currentQuestion]);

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

  const updateQuestionBody = useCallback(
    (body: string) => {
      if (!currentQuestion?.id) return;

      // Update local state immediately
      setCurrentQuestion((prev) => (prev ? { ...prev, body } : null));

      // Clear existing timer
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      // Debounce server update
      const questionId = currentQuestion.id;
      debounceTimerRef.current = setTimeout(async () => {
        if (!questionId) return;
        await update(questionId, { body: body ?? "" });
      }, 500);
    },
    [currentQuestion, update]
  );

  const addOption = useCallback(async () => {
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

    const updated = await update(currentQuestion.id, { options: newOptions });
    if (updated) {
      setCurrentQuestion(updated);
    }
  }, [currentQuestion, update]);

  const removeOption = useCallback(
    async (optionId: number | undefined) => {
      if (!currentQuestion?.id || !optionId) return;

      const newOptions = (currentQuestion.options || []).filter(
        (opt) => opt.id !== optionId
      );

      const updated = await update(currentQuestion.id, { options: newOptions });
      if (updated) {
        setCurrentQuestion(updated);
      }
    },
    [currentQuestion, update]
  );

  const moveOption = useCallback(
    async (optionId: number | undefined, direction: "up" | "down") => {
      if (!currentQuestion?.id || !optionId) return;

      const options = [...(currentQuestion.options || [])];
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

      // Update order
      options.forEach((opt, idx) => {
        opt.order = idx;
      });

      const updated = await update(currentQuestion.id, { options });
      if (updated) {
        setCurrentQuestion(updated);
      }
    },
    [currentQuestion, update]
  );

  const updateOption = useCallback(
    (optionId: number | undefined, updates: Partial<QuestionOption>) => {
      if (!currentQuestion?.id || optionId === undefined) return;

      // Update local state immediately
      const newOptionsLocal = (currentQuestion.options || []).map((opt) =>
        opt.id === optionId ? { ...opt, ...updates } : opt
      );
      setCurrentQuestion((prev) =>
        prev ? { ...prev, options: newOptionsLocal } : null
      );

      // If updating body, use debounce
      if (updates.body !== undefined) {
        const existingTimer = optionDebounceTimersRef.current.get(optionId);
        if (existingTimer) {
          clearTimeout(existingTimer);
        }

        const questionId = currentQuestion.id;
        const timer = setTimeout(async () => {
          if (!questionId) {
            optionDebounceTimersRef.current.delete(optionId);
            return;
          }
          const trimmedBody = updates.body || " ";
          if (trimmedBody.length === 0) {
            optionDebounceTimersRef.current.delete(optionId);
            return;
          }

          const newOptions = (currentQuestion.options || []).map((opt) =>
            opt.id === optionId
              ? { ...opt, ...updates, body: trimmedBody }
              : opt
          );

          await update(questionId, { options: newOptions });

          optionDebounceTimersRef.current.delete(optionId);
        }, 500);

        optionDebounceTimersRef.current.set(optionId, timer);
        return;
      }

      // For other updates (like is_correct), send immediately
      const newOptions = (currentQuestion.options || []).map((opt) =>
        opt.id === optionId ? { ...opt, ...updates } : opt
      );

      // For single choice, ensure only one option is correct
      if (updates.is_correct === true) {
        newOptions.forEach((opt) => {
          if (opt.id !== optionId) {
            opt.is_correct = false;
          }
        });
      }

      // Send immediately for non-body updates
      update(currentQuestion.id, { options: newOptions }).then((updated) => {
        if (updated) {
          setCurrentQuestion(updated);
        }
      });
    },
    [currentQuestion, update]
  );

  const handleImageUpload = useCallback(
    async (optionId: number | undefined, file: File) => {
      if (optionId === undefined) return;

      const imageUrl = await uploadImage(optionId, file);
      if (imageUrl && currentQuestion) {
        const updatedOptions = (currentQuestion.options || []).map((opt) =>
          opt.id === optionId ? { ...opt, image_url: imageUrl } : opt
        );
        setCurrentQuestion({ ...currentQuestion, options: updatedOptions });
      }
    },
    [uploadImage, currentQuestion]
  );

  const handleImageDelete = useCallback(
    async (optionId: number | undefined) => {
      if (optionId === undefined) return;

      const success = await removeImage(optionId);
      if (success && currentQuestion) {
        const updatedOptions = (currentQuestion.options || []).map((opt) =>
          opt.id === optionId ? { ...opt, image_url: null } : opt
        );
        setCurrentQuestion({ ...currentQuestion, options: updatedOptions });
      }
    },
    [removeImage, currentQuestion]
  );

  // Show loading state while loading or creating question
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

  const options = currentQuestion.options || [];

  return (
    <div className="w-full space-y-4">
      <QuestionField value={currentQuestion.body || ""} onChange={updateQuestionBody} />

      <div className="space-y-2">
        <span className="flex items-center justify-between gap-3 text-sm font-medium text-slate-700">
          {t("answerOptions")}
          <Button
            content={t("addOption")}
            color="green"
            onClick={addOption}
          ></Button>
        </span>

        {options.map((option, index) => (
          <div
            key={option.id || index}
            className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-2"
          >
            <div className="flex items-center gap-2">
              <label className="flex items-center cursor-pointer">
                <input
                  type="radio"
                  checked={option.is_correct || false}
                  onChange={() => {
                    updateOption(option.id, { is_correct: !option.is_correct });
                  }}
                  className="mx-1.5 size-5 cursor-pointer accent-blue-700"
                />
              </label>

              <input
                type="text"
                value={option.body || ""}
                onChange={(e) =>
                  updateOption(option.id, { body: e.target.value })
                }
                placeholder={t("optionPlaceholder", { number: index + 1 })}
                className="flex-1 basis-40 h-11 min-w-0 rounded-[10px] border border-slate-300 bg-white px-3.5 text-base outline-none transition-[border-color,box-shadow] placeholder:text-slate-500 focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20"
                spellCheck={true}
              />

              {/* Image upload button */}
              <input
                type="file"
                accept="image/*"
                ref={(el) => {
                  if (el && option.id) {
                    fileInputRefs.current.set(option.id, el);
                  }
                }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file && option.id !== undefined) {
                    handleImageUpload(option.id, file);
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
                  const input = option.id
                    ? fileInputRefs.current.get(option.id)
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
                onClick={() => moveOption(option.id, "up")}
                disabled={index === 0}
                className="grid size-9 shrink-0 place-items-center rounded-lg text-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30"
                title={t("moveUp")}
              >
                <PiCaretUp className="w-4 h-4" />
              </button>

              {/* Move down */}
              <button
                type="button"
                onClick={() => moveOption(option.id, "down")}
                disabled={index === options.length - 1}
                className="grid size-9 shrink-0 place-items-center rounded-lg text-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30"
                title={t("moveDown")}
              >
                <PiCaretDown className="w-4 h-4" />
              </button>

              {/* Remove option */}
              <button
                type="button"
                onClick={() => removeOption(option.id)}
                className="grid size-9 shrink-0 place-items-center rounded-lg text-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                title={t("removeOption")}
              >
                <PiX className="w-4 h-4" />
              </button>
            </div>

            {/* Image preview */}
            {option.image_url && (
              <div className="relative ml-8 mt-1 w-fit">
                <div className="relative h-40 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <Image
                    src={option.image_url}
                    alt={option.body || "Изображение опции"}
                    fill
                    className="object-contain"
                    unoptimized
                  />
                </div>
                {/* <input spellCheck={true}
                    type="range"
                    className="w-full absolute h-2 bottom-0 left-0"
                    max={100}
                    min={10}
                    onChange={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setImgSize(Number(e.target.value));
                    }}
                  /> */}
                <button
                  type="button"
                  onClick={() => {
                    if (option.id !== undefined) {
                      handleImageDelete(option.id);
                    }
                  }}
                  className="absolute -right-2 -top-2 grid size-8 place-items-center rounded-lg border border-slate-300 bg-white text-slate-600 transition-colors hover:border-red-700 hover:text-red-700"
                  title={t("removeImage")}
                >
                  <PiTrash className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
