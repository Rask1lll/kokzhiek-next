"use client";

import { useTranslations } from "next-intl";
import {
  useQuestionSettings,
  invalidateQuestions,
} from "./useQuestionSettings";
import { SettingsLoading, SignPanel } from "../editorUi";

export function SignSettingsModal({ widgetId }: { widgetId: number }) {
  const {
    currentQuestion,
    setCurrentQuestion,
    loading,
    update,
    uploadSign,
    removeSign,
  } = useQuestionSettings(widgetId);
  const t = useTranslations("editorUi");

  if (loading || !currentQuestion)
    return (
      <SettingsLoading title={t("signTitle")} />
    );

  const signUrl = currentQuestion.sign_url || null;

  const signSize =
    currentQuestion.data &&
    typeof currentQuestion.data === "object" &&
    "signSize" in currentQuestion.data &&
    typeof currentQuestion.data.signSize === "string"
      ? (currentQuestion.data.signSize as string)
      : "md";

  const conditionalSignMode =
    currentQuestion.data &&
    typeof currentQuestion.data === "object" &&
    "conditionalSignMode" in currentQuestion.data &&
    typeof (currentQuestion.data as { conditionalSignMode?: string })
      .conditionalSignMode === "string"
      ? (currentQuestion.data as { conditionalSignMode?: string })
          .conditionalSignMode
      : "inline";

  const handleImageUpload = async (file: File) => {
    if (!currentQuestion.id) return;
    const url = await uploadSign(currentQuestion.id, file);
    if (url) {
      setCurrentQuestion((prev) => (prev ? { ...prev, sign_url: url } : null));
      invalidateQuestions(widgetId);
    }
  };

  const handleImageDelete = async () => {
    if (!currentQuestion.id) return;
    const success = await removeSign(currentQuestion.id);
    if (success) {
      setCurrentQuestion((prev) => (prev ? { ...prev, sign_url: null } : null));
      invalidateQuestions(widgetId);
    }
  };

  const handleSignSizeChange = (size: string) => {
    if (!currentQuestion.id) return;
    const newData = { ...currentQuestion.data, signSize: size };
    setCurrentQuestion((prev) => (prev ? { ...prev, data: newData } : null));
    update(currentQuestion.id, { data: newData }).then(() =>
      invalidateQuestions(widgetId),
    );
  };

  const handleSignModeChange = (mode: "inline" | "absolute") => {
    if (!currentQuestion.id) return;
    const newData = { ...currentQuestion.data, conditionalSignMode: mode };
    setCurrentQuestion((prev) => (prev ? { ...prev, data: newData } : null));
    update(currentQuestion.id, { data: newData }).then(() =>
      invalidateQuestions(widgetId),
    );
  };

  return (
    <SignPanel
      url={signUrl}
      size={signSize}
      mode={conditionalSignMode}
      onUpload={handleImageUpload}
      onRemove={handleImageDelete}
      onSize={handleSignSizeChange}
      onMode={handleSignModeChange}
    />
  );
}
