"use client";

import { useTranslations } from "next-intl";
import { SettingsLoading, SignPanel } from "@/shared/ui/editor";
import { useQuestionSettings } from "../model/useQuestionSettings";

export function SignSettingsModal({ widgetId }: { widgetId: number }) {
  const { question, save, setImage } = useQuestionSettings(widgetId);
  const t = useTranslations("editorUi");

  if (!question) return <SettingsLoading title={t("signTitle")} />;

  return (
    <SignPanel
      url={question.sign_url || null}
      size={(question.data?.signSize as string) || "md"}
      mode={(question.data?.conditionalSignMode as string) || "inline"}
      onUpload={(file) => setImage("sign_url", file)}
      onRemove={() => setImage("sign_url", null)}
      onSize={(signSize) => save({ data: { signSize } })}
      onMode={(conditionalSignMode) => save({ data: { conditionalSignMode } })}
    />
  );
}
