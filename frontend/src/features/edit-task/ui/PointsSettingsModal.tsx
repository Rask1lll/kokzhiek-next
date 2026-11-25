"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { buttonClass } from "@/shared/ui/button";
import { DialogCard } from "@/shared/ui/dialog";
import { SettingsLoading } from "@/shared/ui/editor";
import { TextField } from "@/shared/ui/fields";
import { useQuestionSettings } from "../model/useQuestionSettings";

export function PointsSettingsModal({ widgetId }: { widgetId: number }) {
  const { question, save } = useQuestionSettings(widgetId);
  const t = useTranslations("editorUi");
  const tCommon = useTranslations("common");
  const [typed, setTyped] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  if (!question) return <SettingsLoading title={t("pointsTitle")} />;

  const points = typed ?? question.points;
  const isDirty = points !== question.points;

  const handleSave = async () => {
    setSaving(true);
    await save({ points: Math.max(0, Math.min(100, points)) });
    setTyped(null);
    setSaving(false);
  };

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
        value={points}
        onChange={(e) => setTyped(parseInt(e.target.value) || 0)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && isDirty) handleSave();
        }}
        autoFocus
      />
    </DialogCard>
  );
}
