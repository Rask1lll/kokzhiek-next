"use client";

import Button from "@/app/components/Button/Button";
import { useEffect, useCallback, useRef, useState } from "react";
import { useQuestions } from "@/app/hooks/useQuestions";
import { Question } from "@/app/types/question";
import { useTranslations } from "next-intl";
import { PiCaretDown, PiX } from "react-icons/pi";

type DropDownProps = {
  widgetId: number;
};

type DropdownData = {
  id: string;
  correct_index: number;
};

export default function DropDown({ widgetId }: DropDownProps) {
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
  const [editingDropdown, setEditingDropdown] = useState<string | null>(null);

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
        const trimmedBody = body;
        if (trimmedBody.length === 0) return;

        update(questionId, { body: trimmedBody });
      }, 500);
    },
    [currentQuestion, update]
  );

  const insertDropdown = useCallback(async () => {
    if (!currentQuestion?.id) return;

    const dropdowns = (currentQuestion.data?.dropdowns as DropdownData[]) || [];
    const dropdownId = `dropdown${dropdowns.length + 1}`;
    const placeholder = `{{${dropdownId}}}`;
    const newBody = (currentQuestion.body || "") + placeholder;
    const newDropdowns = [...dropdowns, { id: dropdownId, correct_index: 0 }];

    // Create initial options for this dropdown
    const newOptions = [
      ...(currentQuestion.options || []),
      {
        body: "",
        image_url: null,
        is_correct: true,
        match_id: dropdownId,
        group: null,
        order: 0,
      },
      {
        body: "",
        image_url: null,
        is_correct: false,
        match_id: dropdownId,
        group: null,
        order: 1,
      },
    ];

    // Send to server and wait for response
    const updated = await update(currentQuestion.id, {
      options: newOptions,
      body: newBody,
      data: { dropdowns: newDropdowns },
    });
    if (updated) {
      // Update UI with data from server
      setCurrentQuestion(updated);
    }
  }, [currentQuestion, update]);

  const removeDropdown = useCallback(
    async (dropdownId: string) => {
      if (!currentQuestion?.id) return;

      const dropdowns =
        (currentQuestion.data?.dropdowns as DropdownData[]) || [];
      const placeholder = `{{${dropdownId}}}`;
      const newBody = (currentQuestion.body || "").replace(placeholder, "");
      const newDropdowns = dropdowns.filter((d) => d.id !== dropdownId);

      // Remove all options with this match_id
      const newOptions = (currentQuestion.options || []).filter(
        (opt) => opt.match_id !== dropdownId
      );

      // Send to server and wait for response
      const updated = await update(currentQuestion.id, {
        options: newOptions,
        body: newBody,
        data: { dropdowns: newDropdowns },
      });
      if (updated) {
        setCurrentQuestion(updated);
        setEditingDropdown(null);
      }
    },
    [currentQuestion, update]
  );

  const addOptionToDropdown = useCallback(
    async (dropdownId: string) => {
      if (!currentQuestion?.id) return;

      // Get existing options for this dropdown
      const dropdownOptions = (currentQuestion.options || []).filter(
        (opt) => opt.match_id === dropdownId
      );
      const nextPosition = dropdownOptions.length;

      const newOptions = [
        ...(currentQuestion.options || []),
        {
          body: ``,
          image_url: null,
          is_correct: false,
          match_id: dropdownId,
          group: null,
          order: nextPosition,
        },
      ];

      // Send to server and wait for response
      const updated = await update(currentQuestion.id, {
        options: newOptions,
      });
      if (updated) {
        setCurrentQuestion(updated);
      }
    },
    [currentQuestion, update]
  );

  const updateOptionText = useCallback(
    async (dropdownId: string, optionId: number | undefined, text: string) => {
      if (!currentQuestion?.id || optionId === undefined) return;

      const newOptions = (currentQuestion.options || []).map((opt) =>
        opt.id === optionId ? { ...opt, body: text } : opt
      );

      // Update UI immediately

      // Send to server
      update(currentQuestion.id, { options: newOptions });

      setCurrentQuestion((prev) =>
        prev ? { ...prev, options: newOptions } : prev
      );
    },
    [currentQuestion, update]
  );

  const removeOption = useCallback(
    async (dropdownId: string, optionId: number | undefined) => {
      if (!currentQuestion?.id || optionId === undefined) return;

      // Get dropdown options
      const dropdownOptions = (currentQuestion.options || []).filter(
        (opt) => opt.match_id === dropdownId
      );

      // Get dropdown data to update correct_index if needed
      const dropdowns =
        (currentQuestion.data?.dropdowns as DropdownData[]) || [];
      const dropdown = dropdowns.find((d) => d.id === dropdownId);
      if (!dropdown) return;

      // Find option to remove
      const optionToRemove = dropdownOptions.find((opt) => opt.id === optionId);
      if (!optionToRemove) return;

      const removedPosition = optionToRemove.order || 0;

      // Remove option
      const newOptions = (currentQuestion.options || []).filter(
        (opt) => opt.id !== optionId
      );

      // Update positions for remaining options
      const reorderedOptions = newOptions.map((opt) => {
        if (
          opt.match_id === dropdownId &&
          opt.order !== undefined &&
          opt.order > removedPosition
        ) {
          return { ...opt, order: opt.order - 1 };
        }
        return opt;
      });

      // Update correct_index if needed
      let newCorrectIndex = dropdown.correct_index;
      if (dropdown.correct_index === removedPosition) {
        newCorrectIndex = Math.max(0, dropdown.correct_index - 1);
      } else if (dropdown.correct_index > removedPosition) {
        newCorrectIndex = dropdown.correct_index - 1;
      }

      const newDropdowns = dropdowns.map((d) =>
        d.id === dropdownId ? { ...d, correct_index: newCorrectIndex } : d
      );

      // Send to server and wait for response
      const updated = await update(currentQuestion.id, {
        options: reorderedOptions,
        data: { dropdowns: newDropdowns },
      });
      if (updated) {
        setCurrentQuestion(updated);
      }
    },
    [currentQuestion, update]
  );

  const updateCorrectIndex = useCallback(
    async (dropdownId: string, correctIndex: number) => {
      if (!currentQuestion?.id) return;

      const dropdowns =
        (currentQuestion.data?.dropdowns as DropdownData[]) || [];
      const newDropdowns = dropdowns.map((d) =>
        d.id === dropdownId ? { ...d, correct_index: correctIndex } : d
      );

      // Update UI immediately
      setCurrentQuestion((prev) =>
        prev
          ? { ...prev, data: { ...prev.data, dropdowns: newDropdowns } }
          : prev
      );

      // Send to server
      update(currentQuestion.id, { data: { dropdowns: newDropdowns } });
    },
    [currentQuestion, update]
  );

  // Render text with inline dropdowns
  const renderPreview = () => {
    if (!currentQuestion?.body) return null;

    const parts = (currentQuestion.body || "").split(/(\{\{[^}]+\}\})/g);

    return parts.map((part, index) => {
      const match = part.match(/\{\{([^}]+)\}\}/);
      if (match) {
        const dropdownId = match[1];
        const dropdowns =
          (currentQuestion.data?.dropdowns as DropdownData[]) || [];
        const dropdown = dropdowns.find((d) => d.id === dropdownId);
        if (dropdown) {
          // Get options for this dropdown
          const dropdownOptions = (currentQuestion.options || [])
            .filter((opt) => opt.match_id === dropdownId)
            .sort((a, b) => (a.order || 0) - (b.order || 0));

          const correctOption = dropdownOptions[dropdown.correct_index];

          return (
            <span key={index} className="inline-block mx-1">
              <button
                type="button"
                onClick={() =>
                  setEditingDropdown(
                    editingDropdown === dropdownId ? null : dropdownId
                  )
                }
                className={`inline-flex items-center gap-1.5 rounded-[10px] border-2 px-3 py-1 text-base font-semibold leading-snug transition-colors ${
                  editingDropdown === dropdownId
                    ? "border-blue-700 bg-blue-700 text-white"
                    : "border-blue-700 bg-ice/60 text-blue-800 hover:bg-ice"
                }`}
              >
                {correctOption?.body || "..."}
                <PiCaretDown className="w-3 h-3" />
              </button>
            </span>
          );
        }
      }
      return <span key={index}>{part}</span>;
    });
  };

  // Get dropdown being edited
  const dropdowns = (currentQuestion?.data?.dropdowns as DropdownData[]) || [];
  const currentDropdown = editingDropdown
    ? dropdowns.find((d) => d.id === editingDropdown)
    : null;

  // Get options for current dropdown
  const currentDropdownOptions = currentDropdown
    ? (currentQuestion?.options || [])
        .filter((opt) => opt.match_id === currentDropdown.id)
        .sort((a, b) => (a.order || 0) - (b.order || 0))
    : [];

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
      {/* Text editor */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-700">
            {t("taskLabel")}
          </span>
          <Button
            content={t("insertList")}
            color="blue"
            size="sm"
            onClick={insertDropdown}
          />
        </div>

        <textarea
          spellCheck
          value={currentQuestion.body || ""}
          onChange={(e) => updateQuestionBody(e.target.value)}
          placeholder={t("insertListPlaceholder")}
          className="min-h-24 w-full rounded-[10px] border border-slate-300 bg-white px-3.5 py-3 text-base leading-relaxed outline-none transition-[border-color,box-shadow] placeholder:text-slate-500 focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20 resize-y"
        />

        <p className="text-sm text-slate-600">
          {t("hintDropdown", { placeholder: "{{id}}" })}
        </p>
      </div>

      {/* Preview */}
      {currentQuestion.body && (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="mb-2 block text-sm font-medium text-slate-700">
            {t("previewClick")}
          </span>
          <div className="text-lg leading-loose text-slate-900">
            {renderPreview()}
          </div>
        </div>
      )}

      {/* Dropdown editor */}
      {currentDropdown && (
        <div className="space-y-3 rounded-xl border-2 border-blue-700 bg-ice/40 p-4">
          <div className="flex items-center justify-between">
            <span className="text-base font-semibold text-blue-800">
              {t("editingList")}
            </span>
            <div className="flex gap-2">
              <Button
                content={t("deleteList")}
                color="red"
                size="sm"
                onClick={() => removeDropdown(currentDropdown.id)}
              />
              <button
                type="button"
                onClick={() => setEditingDropdown(null)}
                className="grid size-9 shrink-0 place-items-center rounded-lg text-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                <PiX className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Options */}
          <div className="space-y-2">
            <span className="text-sm font-medium text-slate-700">
              {t("optionsCorrect")}
            </span>
            {currentDropdownOptions.map((option, index) => (
              <div key={option.id || index} className="flex items-center gap-2">
                <input
                  type="radio"
                  name={`correct-${currentDropdown.id}`}
                  checked={currentDropdown.correct_index === index}
                  onChange={() => updateCorrectIndex(currentDropdown.id, index)}
                  className="size-5 cursor-pointer accent-blue-700"
                />
                <input
                  spellCheck={false}
                  type="text"
                  value={option.body || ""}
                  onChange={(e) =>
                    updateOptionText(
                      currentDropdown.id,
                      option.id,
                      e.target.value
                    )
                  }
                  placeholder={t("Variant")}
                  className="flex-1 h-11 min-w-0 rounded-[10px] border border-slate-300 bg-white px-3.5 text-base outline-none transition-[border-color,box-shadow] placeholder:text-slate-500 focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20"
                />
                <button
                  type="button"
                  onClick={() => removeOption(currentDropdown.id, option.id)}
                  className="grid size-9 shrink-0 place-items-center rounded-lg text-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                >
                  <PiX className="w-4 h-4" />
                </button>
              </div>
            ))}
            <Button
              content={t("addVariant")}
              color="slate"
              size="sm"
              onClick={() => addOptionToDropdown(currentDropdown.id)}
            />
          </div>
        </div>
      )}

      {/* List of all dropdowns */}
      {dropdowns.length > 0 && !editingDropdown && (
        <div className="space-y-2">
          <span className="text-sm font-medium text-slate-700">
            {t("allLists")}
          </span>
          {dropdowns.map((dropdown, index) => {
            const dropdownOptions = (currentQuestion.options || [])
              .filter((opt) => opt.match_id === dropdown.id)
              .sort((a, b) => (a.order || 0) - (b.order || 0));
            const correctOption = dropdownOptions[dropdown.correct_index];

            return (
              <button
                type="button"
                key={dropdown.id}
                onClick={() => setEditingDropdown(dropdown.id)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-left transition-colors hover:border-blue-700"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm text-slate-600">
                    #{index + 1}
                  </span>
                  <span className="text-base text-slate-800">
                    {dropdownOptions.map((opt) => opt.body).join(" / ")}
                  </span>
                </div>
                <span className="text-[15px] font-semibold text-leaf">
                  ✓ {correctOption?.body || "..."}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
