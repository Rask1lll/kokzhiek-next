"use client";

import { useTranslations } from "next-intl";
import { useRichText } from "../../model/useRichText";
import { RichTextToolbar } from "./RichTextToolbar";
import { LineIcon, ToolbarButton, ToolbarGroup } from "./ToolbarButton";

type VerticalAlign = "top" | "center" | "bottom";

type TextWidgetProps = {
  value: string;
  onChange: (value: string) => void;
  verticalAlign: VerticalAlign;
  onVerticalAlignChange: (align: VerticalAlign) => void;
};

const VERTICAL: { align: VerticalAlign; title: string; className: string; icon: string[] }[] = [
  { align: "top", title: "top", className: "", icon: ["M4 4h16", "M12 4v12", "M8 12l4 4 4-4"] },
  {
    align: "center",
    title: "middle",
    className: "flex flex-col justify-center",
    icon: ["M4 12h16", "M12 5v14", "M8 8l4-3 4 3", "M8 16l4 3 4-3"],
  },
  { align: "bottom", title: "bottom", className: "flex flex-col justify-end", icon: ["M4 20h16", "M12 20V8", "M8 12l4-4 4 4"] },
];

export function TextWidget({ value, onChange, verticalAlign, onVerticalAlignChange }: TextWidgetProps) {
  const t = useTranslations("richText");
  const { editorRef, ...editor } = useRichText(value, onChange);
  const current = VERTICAL.find((v) => v.align === verticalAlign);

  return (
    <div className="relative flex h-full w-full flex-col">
      <RichTextToolbar editor={editor}>
        <ToolbarGroup>
          {VERTICAL.map(({ align, title, icon }) => (
            <ToolbarButton
              key={align}
              onClick={() => onVerticalAlignChange(align)}
              active={verticalAlign === align}
              title={t(title)}
            >
              <LineIcon paths={icon} />
            </ToolbarButton>
          ))}
        </ToolbarGroup>
      </RichTextToolbar>

      <div className={`flex-1 ${current?.className ?? ""}`}>
        <div
          ref={editorRef}
          {...editor.editorProps}
          className="w-full text-wrap min-h-[80px] p-2 outline-none rounded-lg text-[17px] leading-[1.7] text-slate-900 max-w-none
            *:my-1 [&_ul]:ml-6 [&_ul]:list-disc [&_ol]:ml-6 [&_ol]:list-decimal [&_li]:marker:text-blue-700
            focus:bg-slate-50 empty:before:content-[attr(data-placeholder)] empty:before:text-slate-500
            cursor-text"
          data-placeholder={t("placeholder")}
        />
      </div>
    </div>
  );
}
