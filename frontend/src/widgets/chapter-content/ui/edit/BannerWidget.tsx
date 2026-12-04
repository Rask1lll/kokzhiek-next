"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ColorInput, FileButton, RemoveButton, Segmented, Swatch } from "@/shared/ui/editor";
import type { BannerData } from "../../lib/banner";

type BannerWidgetProps = {
  value: BannerData;
  onChange: (data: BannerData) => void;
  onFileUpload?: (file: File) => Promise<string | null>;
};

const FONT_SIZES = [
  { label: "S", value: "sm" as const },
  { label: "M", value: "lg" as const },
  { label: "L", value: "2xl" as const },
  { label: "XL", value: "3xl" as const },
];

const BG_PRESETS = [
  "#1e40af", "#0f766e", "#15803d", "#b91c1c",
  "#7c3aed", "#c2410c", "#0c4a6e", "#1e293b",
];

const TEXT_PRESETS = ["#ffffff", "#f8fafc", "#fef08a", "#fde68a", "#000000"];

const FONT_CLASS: Record<string, string> = {
  sm: "text-sm",
  base: "text-base",
  lg: "text-lg",
  xl: "text-xl",
  "2xl": "text-2xl",
  "3xl": "text-3xl",
};

/** Main widget: preview + text input only */
export function BannerWidget({ value, onChange }: BannerWidgetProps) {
  const tr = useTranslations("richText");

  return (
    <div className="w-full space-y-3">
      {/* Live preview */}
      <div
        className={`w-full rounded-2xl px-5 font-bold leading-tight text-center break-words ${FONT_CLASS[value.fontSize] || "text-2xl"}`}
        style={{
          backgroundColor: value.bgColor,
          color: value.textColor,
          height: `${value.height}px`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          ...(value.bgImage
            ? {
                backgroundImage: `url(${value.bgImage})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }
            : {}),
        }}
      >
        {value.text || tr("banner")}
      </div>

      {/* Text input */}
      <input
        type="text"
        value={value.text}
        onChange={(e) => onChange({ ...value, text: e.target.value })}
        placeholder={tr("bannerText")}
        className="h-11 w-full rounded-[10px] border border-slate-300 bg-white px-3.5 text-base outline-none focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20 placeholder:text-slate-500"
      />
    </div>
  );
}

/** Settings panel for WidgetMenu dropdown */
export function BannerSettings({ value, onChange, onFileUpload }: BannerWidgetProps) {
  const tr = useTranslations("richText");
  const tUi = useTranslations("editorUi");
  const [isUploading, setIsUploading] = useState(false);

  const update = (patch: Partial<BannerData>) => {
    onChange({ ...value, ...patch });
  };

  const handleBgImageUpload = async (file: File) => {
    if (!onFileUpload) return;
    setIsUploading(true);
    try {
      const url = await onFileUpload(file);
      if (url) update({ bgImage: url });
    } finally {
      setIsUploading(false);
    }
  };

  const colorRow = (label: string, presets: string[], value: string, pick: (color: string) => void) => (
    <div>
      <p className="mb-2 text-[13px] font-semibold text-slate-800">{label}</p>
      <div className="flex flex-wrap gap-2">
        {presets.map((color) => (
          <Swatch key={color} color={color} active={value === color} onClick={() => pick(color)} />
        ))}
      </div>
      <div className="mt-2">
        <ColorInput label={tr("custom")} value={value} onChange={pick} />
      </div>
    </div>
  );

  return (
    <div className="space-y-4 rounded-lg bg-slate-50 p-3">
      {colorRow(tr("bannerBg"), BG_PRESETS, value.bgColor, (bgColor) => update({ bgColor }))}
      <div className="flex flex-wrap items-center gap-2">
        <FileButton busy={isUploading} onFile={handleBgImageUpload}>
          {tUi(value.bgImage ? "replace" : "upload")}
        </FileButton>
        {value.bgImage && <RemoveButton onClick={() => update({ bgImage: undefined })}>{tUi("remove")}</RemoveButton>}
      </div>
      {colorRow(tr("color"), TEXT_PRESETS, value.textColor, (textColor) => update({ textColor }))}
      <Segmented
        label={tr("textSize")}
        value={value.fontSize}
        options={FONT_SIZES.map((size) => ({ key: size.value, label: size.label }))}
        onChange={(fontSize) => update({ fontSize })}
      />
      <label className="block text-[13px] font-semibold text-slate-800">
        {tr("bannerHeight", { n: value.height })}
        <input
          type="range"
          min="80"
          max="400"
          value={value.height}
          onChange={(e) => update({ height: Number(e.target.value) })}
          className="mt-2 block w-full accent-blue-700"
        />
      </label>
    </div>
  );
}
