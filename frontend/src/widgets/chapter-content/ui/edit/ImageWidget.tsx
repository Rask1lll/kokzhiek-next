"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { WidgetData } from "@/entities/block";
import { FileButton } from "@/shared/ui/editor";
import { ImageCropModal } from "./ImageCropModal";

type ImageWidgetProps = {
  value: WidgetData; // URL of the image
  onChange: (value: string) => void;
  onFileUpload?: (file: File) => Promise<string | null>; // Returns new URL or null on error
  onTextChange?: (text: string) => void;
};

export function ImageWidget({
  value,
  onChange,
  onFileUpload,
  onTextChange,
}: ImageWidgetProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [showCrop, setShowCrop] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileTitle, setFileTitle] = useState<string>(String(value.text ?? ""));
  const t = useTranslations();

  const handleFile = async (file: File) => {
    setSelectedFile(file);
    setShowCrop(true);
  };

  const handleCropComplete = async (croppedFile: File) => {
    setShowCrop(false);

    if (onFileUpload) {
      setIsUploading(true);
      try {
        const newUrl = await onFileUpload(croppedFile);
        if (newUrl) {
          onChange(newUrl);
        }
      } catch (err) {
        console.error("Error uploading image:", err);
      } finally {
        setIsUploading(false);
        setSelectedFile(null);
      }
    } else {
      // Fallback: create object URL for preview
      const url = URL.createObjectURL(croppedFile);
      onChange(url);
      setSelectedFile(null);
    }
  };

  const handleCropCancel = () => {
    setShowCrop(false);
    setSelectedFile(null);
  };
  const imageUrl =
    value?.url && typeof value.url === "string" ? value.url : null;

  return (
    <div className="flex w-full flex-col items-start gap-3 pr-11">
      {onTextChange && (
        <input
          type="text"
          className="h-11 w-full rounded-[10px] border border-slate-300 bg-white px-3.5 text-base outline-none focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20 placeholder:text-slate-500"
          placeholder={t("taskEditor.image_title")}
          onChange={(e) => {
            onTextChange(e.target.value);
            setFileTitle(e.target.value);
          }}
          value={fileTitle}
        />
      )}
      {imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl} alt="" className="max-h-[420px] w-full rounded-2xl object-contain" />
      )}
      <FileButton accept="image/*" busy={isUploading} onFile={handleFile}>
        {t(imageUrl ? "taskEditor.replacePhoto" : "taskEditor.uploadPhoto")}
      </FileButton>
      {showCrop && selectedFile && (
        <ImageCropModal imageFile={selectedFile} onCrop={handleCropComplete} onCancel={handleCropCancel} />
      )}
    </div>
  );
}
