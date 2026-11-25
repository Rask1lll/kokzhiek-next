"use client";

import { useTranslations } from "next-intl";
import { DialogCard } from "@/shared/ui/dialog";
import { SettingsLoading } from "@/shared/ui/editor";
import { TextareaField } from "@/shared/ui/fields";
import { useQuestionSettings } from "../model/useQuestionSettings";

export function HintSettingsModal({ widgetId }: { widgetId: number }) {
  const { question, saveLater } = useQuestionSettings(widgetId);
  const t = useTranslations("editorUi");

  if (!question) return <SettingsLoading title={t("hintTitle")} />;

  return (
    <DialogCard title={t("hintTitle")} subtitle={t("hintHint")}>
      <TextareaField
        label={t("hintTitle")}
        rows={3}
        defaultValue={(question.data?.hint as string) || ""}
        onChange={(e) => saveLater({ data: { hint: e.target.value.trim() } })}
        placeholder={t("hintPlaceholder")}
        autoFocus
      />
    </DialogCard>
  );
}
