"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { DialogCard } from "@/app/components/ui/Dialog";
import { colors } from "@/app/libs/colors";
import { useQuestionSettings, invalidateQuestions } from "./useQuestionSettings";
import { ColorInput, FileButton, RemoveButton, SettingsLoading, Swatch } from "../editorUi";

export function BgSettingsModal({ widgetId }: { widgetId: number }) {
  const {
    currentQuestion,
    setCurrentQuestion,
    loading,
    update,
    uploadQuestionImage,
    removeQuestionImage,
  } = useQuestionSettings(widgetId);
  const t = useTranslations("editorUi");

  if (loading || !currentQuestion)
    return (
      <SettingsLoading title={t("bgTitle")} />
    );

  const bgColor =
    currentQuestion.data &&
    typeof currentQuestion.data === "object" &&
    "bgColor" in currentQuestion.data &&
    typeof currentQuestion.data.bgColor === "string"
      ? currentQuestion.data.bgColor
      : "";

  const handleColorUpload = (code: string) => {
    if (!currentQuestion.id) return;
    const newData = { ...currentQuestion.data, bgColor: code };
    setCurrentQuestion((prev) => (prev ? { ...prev, data: newData } : null));
    update(currentQuestion.id, { data: newData }).then(() =>
      invalidateQuestions(widgetId)
    );
  };

  const handleColorDelete = () => {
    if (!currentQuestion.id) return;
    const newData = { ...currentQuestion.data, bgColor: "" };
    setCurrentQuestion((prev) => (prev ? { ...prev, data: newData } : null));
    update(currentQuestion.id, { data: newData }).then(() =>
      invalidateQuestions(widgetId)
    );
  };

  const handleImageUpload = async (file: File) => {
    if (!currentQuestion.id) return;
    const imageUrl = await uploadQuestionImage(currentQuestion.id, file);
    if (imageUrl) {
      setCurrentQuestion((prev) =>
        prev ? { ...prev, image_url: imageUrl } : null
      );
      invalidateQuestions(widgetId);
    }
  };

  const handleImageDelete = async () => {
    if (!currentQuestion.id) return;
    const success = await removeQuestionImage(currentQuestion.id);
    if (success) {
      setCurrentQuestion((prev) =>
        prev ? { ...prev, image_url: null } : null
      );
      invalidateQuestions(widgetId);
    }
  };

  return (
    <DialogCard title={t("bgTitle")} subtitle={t("bgHint")}>
      <div className="flex flex-wrap gap-2.5 p-0.5">
        {colors.map((color) => (
          <Swatch key={color.code} color={color.code} active={bgColor === color.code} onClick={() => handleColorUpload(color.code)} />
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <ColorInput label={t("customColor")} value={bgColor || "#ffffff"} onChange={handleColorUpload} />
        {bgColor && <RemoveButton onClick={handleColorDelete}>{t("removeColor")}</RemoveButton>}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-slate-200 pt-5">
        {currentQuestion.image_url && (
          <span className="relative h-16 w-24 overflow-hidden rounded-xl border border-slate-200">
            <Image src={currentQuestion.image_url} alt="" fill className="object-cover" unoptimized />
          </span>
        )}
        <FileButton onFile={handleImageUpload}>{t(currentQuestion.image_url ? "replace" : "upload")}</FileButton>
        {currentQuestion.image_url && <RemoveButton onClick={handleImageDelete}>{t("remove")}</RemoveButton>}
      </div>
    </DialogCard>
  );
}
