"use client";

import { useEffect, useCallback, useRef, useState } from "react";
import Image from "next/image";
import { useQuestions } from "@/app/hooks/useQuestions";
import { Question } from "@/app/types/question";
import { useTranslations } from "next-intl";
import { PiImage, PiTrash } from "react-icons/pi";

type DragDropProps = {
  widgetId: number;
};

export default function DragDrop({ widgetId }: DragDropProps) {
  const t = useTranslations("taskEditor");
  const { questions, loading, update, uploadImage, removeImage } =
    useQuestions(widgetId);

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
  const fileInputRefs = useRef<Map<number, HTMLInputElement>>(new Map());

  // Cleanup timers on unmount
  useEffect(() => {
    const debounceTimer = debounceTimerRef.current;
    return () => {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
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

  const addCell = useCallback(async () => {
    if (!currentQuestion?.id) return;

    const cells = (currentQuestion.data?.cells as string[]) || [];
    const cellId = String(cells.length);
    const placeholder = `{{{${cellId}}}}`;
    const newBody = (currentQuestion.body || "") + placeholder;
    const newCells = [...cells, cellId];

    // Create new option for this cell
    const newOptions = [
      ...(currentQuestion.options || []),
      {
        body: "",
        image_url: null,
        is_correct: true,
        match_id: null,
        group: null,
        order: parseInt(cellId),
      },
    ];

    // Send to server and wait for response
    const updated = await update(currentQuestion.id, {
      options: newOptions,
      body: newBody,
      data: { cells: newCells },
    });
    if (updated) {
      // Update UI with data from server
      setCurrentQuestion(updated);
    }
  }, [currentQuestion, update]);

  const updateCellAnswer = useCallback(
    async (cellId: string, answer: string) => {
      if (!currentQuestion?.id) return;

      const cells = (currentQuestion.data?.cells as string[]) || [];
      const cellArrayIndex = cells.indexOf(cellId);
      // Find option by array index (position renumbers after deletion)
      const existingOption = (currentQuestion.options || []).find(
        (opt) => opt.position === cellArrayIndex
      );

      if (existingOption?.id) {
        // Update existing option by ID - optimistic update
        const newOptions = (currentQuestion.options || []).map((opt) =>
          opt.id === existingOption.id ? { ...opt, body: answer.trim() } : opt
        );

        // Update UI immediately
        setCurrentQuestion((prev) =>
          prev ? { ...prev, options: newOptions } : prev
        );

        // Send to server
        update(currentQuestion.id, { options: newOptions });
      } else {
        // Create new option - wait for server response to get ID
        const newOptions = [
          ...(currentQuestion.options || []),
          {
            body: answer.trim(),
            image_url: null,
            is_correct: true,
            match_id: null,
            group: null,
            order: cellArrayIndex,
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

  const deleteCell = useCallback(
    async (cellId: string) => {
      if (!currentQuestion?.id) return;

      const cells = (currentQuestion.data?.cells as string[]) || [];
      const cellArrayIndex = cells.indexOf(cellId);

      // Find option by array index (position renumbers after deletion)
      const optionToDelete = (currentQuestion.options || []).find(
        (opt) => opt.position === cellArrayIndex
      );

      if (!optionToDelete?.id) return;

      // Remove cell from data.cells
      const newCells = cells.filter((c) => c !== cellId);

      // Remove placeholder from body
      const placeholder = `{{{${cellId}}}}`;
      const newBody = (currentQuestion.body || "").replace(placeholder, "");

      // Remove option by ID
      const newOptions = (currentQuestion.options || []).filter(
        (opt) => opt.id !== optionToDelete.id
      );

      // Update order for remaining options (position is read-only from server)
      const reorderedOptions = newOptions.map((opt) => {
        if (opt.position !== undefined && opt.position > cellArrayIndex) {
          return { ...opt, order: opt.position - 1 };
        }
        return opt;
      });

      // Send to server and wait for response
      const updated = await update(currentQuestion.id, {
        options: reorderedOptions,
        body: newBody,
        data: { cells: newCells },
      });
      if (updated) {
        // Update UI with data from server
        setCurrentQuestion(updated);
      }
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
      <div className="rounded-xl bg-sun/25 p-4 text-[15px]">{t("loadError")}</div>
    );
  }

  const cells = (currentQuestion.data?.cells as string[]) || [];

  return (
    <div className="w-full space-y-4">
      {/* Заголовок с кнопкой */}
      <div className="flex flex-wrap items-start justify-between gap-3 pr-12">
        <div>
          <p className="text-sm font-medium text-slate-700">{t("taskText")}</p>
          <p className="mt-0.5 text-sm text-slate-600">{t("hintContainers", { placeholder: "{{{id}}}" })}</p>
        </div>
        <button
          onClick={addCell}
          className="inline-flex h-9 shrink-0 items-center gap-2 rounded-[10px] border border-slate-300 bg-white px-3.5 text-sm font-semibold text-blue-700 hover:border-slate-400"
        >
          <span>+</span>
          {t("addContainer")}
        </button>
      </div>

      {/* Текстовое поле */}
      <textarea
        spellCheck
        className="min-h-24 w-full rounded-[10px] border border-slate-300 bg-white px-3.5 py-3 text-base leading-relaxed outline-none transition-[border-color,box-shadow] placeholder:text-slate-500 focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20 resize-y"
        placeholder={t("questionPlaceholder")}
        value={currentQuestion.body || ""}
        onChange={(e) => {
          updateQuestionBody(e.target.value);
          e.target.style.height = `${e.target.scrollHeight}px`;
        }}
      ></textarea>

      {/* Контейнеры */}
      <div className="rounded-xl bg-slate-50 p-4">
        <div className="flex items-center gap-2 mb-4">
          <h3 className="text-sm font-medium text-slate-700">
            {t("answerContainers")}
          </h3>
        </div>

        {cells.length === 0 ? (
          <p className="rounded-xl border-2 border-dashed border-slate-300 px-4 py-6 text-center text-[15px] text-slate-600">
            {t("noContainers")}
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {cells.map((cellId, cellArrayIndex) => {
              // Find option by array index (position renumbers after deletion)
              const option = (currentQuestion.options || []).find(
                (opt) => opt.position === cellArrayIndex
              );
              return (
                <div
                  key={cellId}
                  className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-2"
                >
                  <div className="flex items-center gap-3">
                    <div className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-ice font-bold text-blue-800">
                      {cellId}
                    </div>
                    <input
                      spellCheck
                      type="text"
                      placeholder={t("enterCorrectAnswer")}
                      value={option?.body || ""}
                      className="flex-1 basis-40 h-11 min-w-0 rounded-[10px] border border-slate-300 bg-white px-3.5 text-base outline-none transition-[border-color,box-shadow] placeholder:text-slate-500 focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20"
                      onChange={(e) => {
                        updateCellAnswer(cellId, e.target.value);
                      }}
                    />
                    {/* Image upload button */}
                    <input
                      type="file"
                      accept="image/*"
                      ref={(el) => {
                        if (el && option?.id) {
                          fileInputRefs.current.set(option.id, el);
                        }
                      }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file && option?.id !== undefined) {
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
                        const input = option?.id
                          ? fileInputRefs.current.get(option.id)
                          : null;
                        input?.click();
                      }}
                      className="grid size-9 shrink-0 place-items-center rounded-lg text-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                      title={t("addImage")}
                    >
                      <PiImage className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        deleteCell(cellId);
                      }}
                      className="grid size-9 shrink-0 place-items-center rounded-lg text-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                    >
                      <PiTrash className="w-5 h-5" />
                    </button>
                  </div>
                  {/* Image preview */}
                  {option?.image_url && (
                    <div className="relative ml-12 mt-1 w-fit">
                      <Image
                        src={option.image_url}
                        alt={option.body || ""}
                        width={100}
                        height={100}
                        className="h-auto w-40 rounded-xl"
                      />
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
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
