"use client";

import { useState } from "react";
import { SignPanel } from "../editorUi";

type WidgetSignSettingsProps = {
  signUrl?: string;
  signSize?: string;
  signMode?: string;
  onChange: (patch: { signUrl?: string; signSize?: string; signMode?: string }) => void;
  onFileUpload?: (file: File) => Promise<string | null>;
};

export default function WidgetSignSettings({
  signUrl: initialSignUrl,
  signSize: initialSignSize = "md",
  signMode: initialSignMode = "inline",
  onChange,
  onFileUpload,
}: WidgetSignSettingsProps) {
  const [isUploading, setIsUploading] = useState(false);

  // Local state so the modal UI updates immediately (props are a snapshot from addContent)
  const [signUrl, setSignUrl] = useState(initialSignUrl);
  const [signSize, setSignSize] = useState(initialSignSize);
  const [signMode, setSignMode] = useState(initialSignMode);

  const handleUpload = async (file: File) => {
    if (!onFileUpload) return;

    setIsUploading(true);
    try {
      const url = await onFileUpload(file);
      if (url) {
        setSignUrl(url);
        onChange({ signUrl: url, signSize, signMode });
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = () => {
    setSignUrl(undefined);
    onChange({ signUrl: undefined, signSize, signMode });
  };

  const handleSizeChange = (size: string) => {
    setSignSize(size);
    onChange({ signUrl, signSize: size, signMode });
  };

  const handleModeChange = (mode: string) => {
    setSignMode(mode);
    onChange({ signUrl, signSize, signMode: mode });
  };

  return (
    <SignPanel
      url={signUrl}
      size={signSize}
      mode={signMode}
      busy={isUploading}
      onUpload={handleUpload}
      onRemove={handleDelete}
      onSize={handleSizeChange}
      onMode={handleModeChange}
    />
  );
}
