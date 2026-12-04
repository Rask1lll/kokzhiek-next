"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { WidgetData } from "@/entities/block";
import { FileButton } from "@/shared/ui/editor";

type AudioWidgetProps = {
  value: WidgetData;
  onChange: (value: string) => void;
  onFileUpload?: (file: File) => Promise<string | null>;
  onTextChange?: (text: string) => void;
};

export function AudioWidget({
  value,
  onChange,
  onFileUpload,
  onTextChange,
}: AudioWidgetProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [fileTitle, setFileTitle] = useState<string>(String(value?.text ?? ""));
  const t = useTranslations();

  const handleFile = async (file: File) => {
    if (onFileUpload) {
      setIsUploading(true);
      try {
        const newUrl = await onFileUpload(file);
        if (newUrl) {
          onChange(newUrl);
        }
      } catch (err) {
        console.error("Error uploading audio:", err);
      } finally {
        setIsUploading(false);
      }
    } else {
      onChange(file.name);
    }
  };

  const audioUrl =
    value?.url && typeof value.url === "string" ? value.url : null;

  return (
    <div className="flex w-full flex-col items-start gap-3 pr-11">
      {onTextChange && (
        <input
          type="text"
          className="h-11 w-full rounded-[10px] border border-slate-300 bg-white px-3.5 text-base outline-none focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20 placeholder:text-slate-500"
          placeholder={t("taskEditor.audio_title")}
          onChange={(e) => {
            onTextChange(e.target.value);
            setFileTitle(e.target.value);
          }}
          value={fileTitle}
        />
      )}
      {audioUrl && (
        <audio src={audioUrl} controls className="w-full" />
      )}
      <FileButton accept="audio/*" busy={isUploading} onFile={handleFile}>
        {t(audioUrl ? "richText.replaceAudio" : "richText.uploadAudio")}
      </FileButton>
    </div>
  );
}
