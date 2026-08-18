"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { DialogCard } from "@/app/components/ui/Dialog";
import { TextareaField } from "@/app/components/ui/fields";
import { SettingsLoading } from "../editorUi";
import { useQuestionSettings, invalidateQuestions } from "./useQuestionSettings";

export function HintSettingsModal({ widgetId }: { widgetId: number }) {
  const { currentQuestion, setCurrentQuestion, loading, update } =
    useQuestionSettings(widgetId);
  const t = useTranslations("editorUi");
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  if (loading || !currentQuestion)
    return (
      <SettingsLoading title={t("hintTitle")} />
    );

  const hint = (currentQuestion.data as { hint?: string })?.hint || "";

  const updateHint = (value: string) => {
    if (!currentQuestion.id) return;
    const trimmedHint = value.trim();
    const newData = {
      ...currentQuestion.data,
      hint: trimmedHint || undefined,
    };
    if (!trimmedHint) delete newData.hint;
    setCurrentQuestion((prev) => (prev ? { ...prev, data: newData } : null));

    if (debounceRef.current) clearTimeout(debounceRef.current);
    const questionId = currentQuestion.id;
    debounceRef.current = setTimeout(() => {
      update(questionId, { data: newData }).then(() =>
        invalidateQuestions(widgetId)
      );
    }, 500);
  };

  return (
    <DialogCard title={t("hintTitle")} subtitle={t("hintHint")}>
      <TextareaField
        label={t("hintTitle")}
        rows={3}
        defaultValue={hint}
        onChange={(e) => updateHint(e.target.value)}
        placeholder={t("hintPlaceholder")}
        autoFocus
      />
    </DialogCard>
  );
}
