"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { buttonClass } from "@/app/components/ui/button";
import { DialogCard } from "@/app/components/ui/Dialog";
import { TextField } from "@/app/components/ui/fields";
import { SettingsLoading } from "../editorUi";
import { useQuestionSettings, invalidateQuestions } from "./useQuestionSettings";

export function PointsSettingsModal({ widgetId }: { widgetId: number }) {
  const { currentQuestion, loading, update } =
    useQuestionSettings(widgetId);
  const t = useTranslations("editorUi");
  const tCommon = useTranslations("common");
  const [localPoints, setLocalPoints] = useState<number>(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (currentQuestion) {
      setLocalPoints(currentQuestion.points);
    }
  }, [currentQuestion]);

  if (loading || !currentQuestion)
    return (
      <SettingsLoading title={t("pointsTitle")} />
    );

  const handleSave = async () => {
    if (!currentQuestion.id) return;
    const validPoints = Math.max(0, Math.min(100, localPoints));
    setSaving(true);
    await update(currentQuestion.id, { points: validPoints });
    invalidateQuestions(widgetId);
    setSaving(false);
  };

  const isDirty = localPoints !== currentQuestion.points;

  return (
    <DialogCard
      title={t("pointsTitle")}
      subtitle={t("pointsHint")}
      footer={
        <button type="button" onClick={handleSave} disabled={!isDirty || saving} className={buttonClass()}>
          {tCommon(saving ? "saving" : "save")}
        </button>
      }
    >
      <TextField
        label={t("points")}
        type="number"
        min="0"
        max="100"
        value={localPoints}
        onChange={(e) => setLocalPoints(parseInt(e.target.value) || 0)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && isDirty) handleSave();
        }}
        autoFocus
      />
    </DialogCard>
  );
}
