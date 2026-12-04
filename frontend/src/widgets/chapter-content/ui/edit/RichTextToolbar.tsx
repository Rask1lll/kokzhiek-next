"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import {
  PiListBullets,
  PiTextAlignCenter,
  PiTextAlignLeft,
  PiTextAlignRight,
  PiTextB,
  PiTextItalic,
  PiTextUnderline,
} from "react-icons/pi";
import type { RichText } from "../../model/useRichText";
import { ColorMenu } from "./ColorMenu";
import { LineIcon, ToolbarButton, ToolbarGroup } from "./ToolbarButton";

const FORMATS = [
  { command: "bold", title: "bold", Icon: PiTextB },
  { command: "italic", title: "italic", Icon: PiTextItalic },
  { command: "underline", title: "underline", Icon: PiTextUnderline },
];

const ALIGNMENTS = [
  { command: "justifyLeft", title: "left", Icon: PiTextAlignLeft },
  { command: "justifyCenter", title: "center", Icon: PiTextAlignCenter },
  { command: "justifyRight", title: "right", Icon: PiTextAlignRight },
];

const FONT_SIZES = [
  { label: "S", className: "text-sm" },
  { label: "M", className: "text-base" },
  { label: "L", className: "text-lg" },
  { label: "XL", className: "text-xl" },
];

const HIGHLIGHT_COLORS = [
  { color: "#FEF08A", label: "yellow" },
  { color: "#BBF7D0", label: "green" },
  { color: "#BAE6FD", label: "sky" },
  { color: "#FBCFE8", label: "pink" },
  { color: "#FED7AA", label: "orange" },
  { color: "#DDD6FE", label: "purple" },
];

const TEXT_COLORS = [
  { color: "#000000", label: "black" },
  { color: "#DC2626", label: "red" },
  { color: "#2563EB", label: "blue" },
  { color: "#16A34A", label: "green" },
  { color: "#9333EA", label: "purple" },
  { color: "#EA580C", label: "orange" },
];

/** Панель форматирования. Свои кнопки виджета передаются в children и встают в конец */
export function RichTextToolbar({ editor, children }: { editor: Pick<RichText, "exec" | "activeFormats" | "setFontSize">; children?: ReactNode }) {
  const t = useTranslations("richText");
  const { exec, activeFormats, setFontSize } = editor;

  const commandGroup = (items: typeof FORMATS) => (
    <ToolbarGroup>
      {items.map(({ command, title, Icon }) => (
        <ToolbarButton
          key={command}
          onClick={() => exec(command)}
          active={activeFormats.includes(command)}
          title={t(title)}
        >
          <Icon className="size-4.5" />
        </ToolbarButton>
      ))}
    </ToolbarGroup>
  );

  return (
    <div className="text-tools flex items-center gap-y-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 sm:flex-wrap">
      {commandGroup(FORMATS)}

      <ToolbarGroup>
        {FONT_SIZES.map(({ label, className }) => (
          <button
            key={label}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setFontSize(className)}
            title={t("size", { size: label })}
            className="h-9 min-w-8 shrink-0 rounded-lg px-1.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
          >
            {label}
          </button>
        ))}
      </ToolbarGroup>

      {commandGroup(ALIGNMENTS)}

      <ToolbarGroup>
        <ToolbarButton onClick={() => exec("insertUnorderedList")} title={t("bullets")}>
          <PiListBullets className="size-4.5" />
        </ToolbarButton>
        <ToolbarButton onClick={() => exec("insertOrderedList")} title={t("numbers")}>
          <span className="text-[15px] font-semibold">1.</span>
        </ToolbarButton>
      </ToolbarGroup>

      <ToolbarGroup>
        <ColorMenu
          title={t("highlight")}
          icon={<LineIcon paths={["M12 20h9", "M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"]} />}
          colors={HIGHLIGHT_COLORS}
          clear={{ color: "transparent", title: t("noHighlight") }}
          initialCustom="#FEF08A"
          onPick={(color) => exec("hiliteColor", color)}
        />
        <ColorMenu
          title={t("color")}
          icon={<LineIcon paths={["M5 18h14", "M8 18l4-12 4 12", "M9.5 14h5"]} />}
          colors={TEXT_COLORS}
          clear={{ color: "#1f2937", title: t("noColor") }}
          sample={<span className="text-sm font-bold text-white">A</span>}
          initialCustom="#DC2626"
          onPick={(color) => exec("foreColor", color)}
        />
      </ToolbarGroup>

      {children}
    </div>
  );
}
