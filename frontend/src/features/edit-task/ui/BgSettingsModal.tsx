"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { DialogCard } from "@/shared/ui/dialog";
import { ColorInput, FileButton, RemoveButton, SettingsLoading, Swatch } from "@/shared/ui/editor";
import { colors } from "../config/colors";
import { useQuestionSettings } from "../model/useQuestionSettings";

export function BgSettingsModal({ widgetId }: { widgetId: number }) {
  const { question, save, saveLater, setImage } = useQuestionSettings(widgetId);
  const t = useTranslations("editorUi");

  if (!question) return <SettingsLoading title={t("bgTitle")} />;

  const bgColor = (question.data?.bgColor as string) || "";
  const setColor = (color: string) => save({ data: { bgColor: color } });

  return (
    <DialogCard title={t("bgTitle")} subtitle={t("bgHint")}>
      <div className="flex flex-wrap gap-2.5 p-0.5">
        {colors.map((color) => (
          <Swatch key={color.code} color={color.code} active={bgColor === color.code} onClick={() => setColor(color.code)} />
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <ColorInput label={t("customColor")} value={bgColor || "#ffffff"} onChange={(color) => saveLater({ data: { bgColor: color } })} />
        {bgColor && <RemoveButton onClick={() => setColor("")}>{t("removeColor")}</RemoveButton>}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-slate-200 pt-5">
        {question.image_url && (
          <span className="relative h-16 w-24 overflow-hidden rounded-xl border border-slate-200">
            <Image src={question.image_url} alt="" fill className="object-cover" unoptimized />
          </span>
        )}
        <FileButton onFile={(file) => setImage("image_url", file)}>{t(question.image_url ? "replace" : "upload")}</FileButton>
        {question.image_url && <RemoveButton onClick={() => setImage("image_url", null)}>{t("remove")}</RemoveButton>}
      </div>
    </DialogCard>
  );
}
