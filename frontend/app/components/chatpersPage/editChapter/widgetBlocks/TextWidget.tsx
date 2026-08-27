"use client";

import { useRef, useEffect, useState } from "react";
import { HexColorPicker } from "react-colorful";
import { Dialog } from "@/app/components/ui/Dialog";
import { buttonClass } from "@/app/components/ui/button";
import { useTranslations } from "next-intl";
import { PiListBullets, PiTextAlignCenter, PiTextAlignLeft, PiTextAlignRight, PiTextB, PiTextItalic, PiTextUnderline } from "react-icons/pi";

const highlightColors = [
  { color: "#FEF08A", label: "yellow" },
  { color: "#BBF7D0", label: "green" },
  { color: "#BAE6FD", label: "sky" },
  { color: "#FBCFE8", label: "pink" },
  { color: "#FED7AA", label: "orange" },
  { color: "#DDD6FE", label: "purple" },
];

const textColors = [
  { color: "#000000", label: "black" },
  { color: "#DC2626", label: "red" },
  { color: "#2563EB", label: "blue" },
  { color: "#16A34A", label: "green" },
  { color: "#9333EA", label: "purple" },
  { color: "#EA580C", label: "orange" },
];

type VerticalAlign = "top" | "center" | "bottom";

type TextWidgetProps = {
  value: string;
  onChange: (value: string) => void;
  verticalAlign?: VerticalAlign;
  onVerticalAlignChange?: (align: VerticalAlign) => void;
};

type FontSize = "small" | "normal" | "large" | "xlarge";

const fontSizes: { label: string; value: FontSize; class: string }[] = [
  { label: "S", value: "small", class: "text-sm" },
  { label: "M", value: "normal", class: "text-base" },
  { label: "L", value: "large", class: "text-lg" },
  { label: "XL", value: "xlarge", class: "text-xl" },
];

// Toolbar button component - defined outside to avoid recreation during render
function ToolbarButton({
  onClick,
  active,
  children,
  title,
}: {
  onClick: () => void;
  active?: boolean;
  children: React.ReactNode;
  title: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseDown={(e) => e.preventDefault()}
      title={title}
      className={`grid size-9 shrink-0 place-items-center rounded-lg text-lg transition-colors ${
        active ? "bg-ice text-blue-700" : "text-slate-700 hover:bg-slate-100"
      }`}
    >
      {children}
    </button>
  );
}

export default function TextWidget({
  value,
  onChange,
  verticalAlign = "top",
  onVerticalAlignChange,
}: TextWidgetProps) {
  const tr = useTranslations("richText");
  const editorRef = useRef<HTMLDivElement>(null);
  const [activeFormats, setActiveFormats] = useState<Set<string>>(new Set());
  const [showHighlight, setShowHighlight] = useState(false);
  const highlightRef = useRef<HTMLDivElement>(null);
  const highlightBtnRef = useRef<HTMLButtonElement>(null);
  const [highlightPos, setHighlightPos] = useState({ top: 0, left: 0 });
  const [showTextColor, setShowTextColor] = useState(false);
  const textColorRef = useRef<HTMLDivElement>(null);
  const textColorBtnRef = useRef<HTMLButtonElement>(null);
  const [textColorPos, setTextColorPos] = useState({ top: 0, left: 0 });
  const savedSelectionRef = useRef<Range | null>(null);
  const skipSyncRef = useRef(false);
  const [customHighlightColor, setCustomHighlightColor] = useState("#FEF08A");
  const [customTextColor, setCustomTextColor] = useState("#DC2626");
  const [colorPickerModal, setColorPickerModal] = useState<
    "highlight" | "textColor" | null
  >(null);

  // Initialize content from value
  useEffect(() => {
    if (skipSyncRef.current) {
      skipSyncRef.current = false;
      return;
    }
    if (editorRef.current && value && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value;
    }
  }, [value]);

  const handleInput = () => {
    if (editorRef.current) {
      skipSyncRef.current = true;
      onChange(editorRef.current.innerHTML);
    }
  };

  const execCommand = (command: string, commandValue?: string) => {
    document.execCommand(command, false, commandValue);
    editorRef.current?.focus();
    updateActiveFormats();
    handleInput();
  };

  const updateActiveFormats = () => {
    const formats = new Set<string>();
    if (document.queryCommandState("bold")) formats.add("bold");
    if (document.queryCommandState("italic")) formats.add("italic");
    if (document.queryCommandState("underline")) formats.add("underline");
    if (document.queryCommandState("justifyLeft")) formats.add("alignLeft");
    if (document.queryCommandState("justifyCenter")) formats.add("alignCenter");
    if (document.queryCommandState("justifyRight")) formats.add("alignRight");
    setActiveFormats(formats);
  };

  const handleSelectionChange = () => {
    updateActiveFormats();
  };

  // Close highlight popup on click outside
  useEffect(() => {
    if (!showHighlight) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        highlightRef.current &&
        !highlightRef.current.contains(e.target as Node)
      ) {
        setShowHighlight(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showHighlight]);

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedSelectionRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    if (savedSelectionRef.current) {
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(savedSelectionRef.current);
      }
    }
  };

  const toggleHighlight = () => {
    saveSelection();
    if (!showHighlight && highlightBtnRef.current) {
      const rect = highlightBtnRef.current.getBoundingClientRect();
      setHighlightPos({ top: rect.bottom + 4, left: rect.left });
    }
    setShowHighlight((v) => !v);
  };

  const applyHighlight = (color: string) => {
    restoreSelection();
    execCommand("hiliteColor", color);
    setShowHighlight(false);
    savedSelectionRef.current = null;
  };

  // Close text color popup on click outside
  useEffect(() => {
    if (!showTextColor) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        textColorRef.current &&
        !textColorRef.current.contains(e.target as Node)
      ) {
        setShowTextColor(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showTextColor]);

  const toggleTextColor = () => {
    saveSelection();
    if (!showTextColor && textColorBtnRef.current) {
      const rect = textColorBtnRef.current.getBoundingClientRect();
      setTextColorPos({ top: rect.bottom + 4, left: rect.left });
    }
    setShowTextColor((v) => !v);
  };

  const applyTextColor = (color: string) => {
    restoreSelection();
    execCommand("foreColor", color);
    setShowTextColor(false);
    savedSelectionRef.current = null;
  };

  const setFontSize = (size: FontSize) => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;

    const range = selection.getRangeAt(0);
    if (range.collapsed) return;

    const selectedText = range.extractContents();
    const span = document.createElement("span");

    const sizeClasses: Record<FontSize, string> = {
      small: "text-sm",
      normal: "text-base",
      large: "text-lg",
      xlarge: "text-xl",
    };

    span.className = sizeClasses[size];
    span.appendChild(selectedText);
    range.insertNode(span);

    selection.removeAllRanges();
    const newRange = document.createRange();
    newRange.selectNodeContents(span);
    selection.addRange(newRange);

    handleInput();
  };

  const editorAlignClass =
    verticalAlign === "center"
      ? "flex flex-col justify-center"
      : verticalAlign === "bottom"
        ? "flex flex-col justify-end"
        : "";

  return (
    <div className="relative flex h-full w-full flex-col">
      {/* Toolbar */}
      <div className="text-tools flex items-center gap-y-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 sm:flex-wrap">
        {/* Text formatting */}
        <div className="mr-1 flex shrink-0 items-center border-r border-slate-200 pr-1">
          <ToolbarButton
            onClick={() => execCommand("bold")}
            active={activeFormats.has("bold")}
            title={tr("bold")}
          >
            <PiTextB className="size-4.5" />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => execCommand("italic")}
            active={activeFormats.has("italic")}
            title={tr("italic")}
          >
            <PiTextItalic className="size-4.5" />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => execCommand("underline")}
            active={activeFormats.has("underline")}
            title={tr("underline")}
          >
            <PiTextUnderline className="size-4.5" />
          </ToolbarButton>
        </div>

        {/* Font size */}
        <div className="mr-1 flex shrink-0 items-center border-r border-slate-200 pr-1">
          {fontSizes.map((size) => (
            <button
              key={size.value}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setFontSize(size.value)}
              title={tr("size", { size: size.label })}
              className="h-9 min-w-8 shrink-0 rounded-lg px-1.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              {size.label}
            </button>
          ))}
        </div>

        {/* Alignment */}
        <div className="mr-1 flex shrink-0 items-center border-r border-slate-200 pr-1">
          <ToolbarButton
            onClick={() => execCommand("justifyLeft")}
            active={activeFormats.has("alignLeft")}
            title={tr("left")}
          >
            <PiTextAlignLeft className="size-4.5" />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => execCommand("justifyCenter")}
            active={activeFormats.has("alignCenter")}
            title={tr("center")}
          >
            <PiTextAlignCenter className="size-4.5" />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => execCommand("justifyRight")}
            active={activeFormats.has("alignRight")}
            title={tr("right")}
          >
            <PiTextAlignRight className="size-4.5" />
          </ToolbarButton>
        </div>

        {/* Vertical alignment */}
        {onVerticalAlignChange && (
          <div className="mr-1 flex shrink-0 items-center border-r border-slate-200 pr-1">
            <ToolbarButton
              onClick={() => onVerticalAlignChange("top")}
              active={verticalAlign === "top"}
              title={tr("top")}
            >
              <svg
                className="size-4.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 4h16" />
                <path d="M12 4v12" />
                <path d="M8 12l4 4 4-4" />
              </svg>
            </ToolbarButton>
            <ToolbarButton
              onClick={() => onVerticalAlignChange("center")}
              active={verticalAlign === "center"}
              title={tr("middle")}
            >
              <svg
                className="size-4.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 12h16" />
                <path d="M12 5v14" />
                <path d="M8 8l4-3 4 3" />
                <path d="M8 16l4 3 4-3" />
              </svg>
            </ToolbarButton>
            <ToolbarButton
              onClick={() => onVerticalAlignChange("bottom")}
              active={verticalAlign === "bottom"}
              title={tr("bottom")}
            >
              <svg
                className="size-4.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 20h16" />
                <path d="M12 20V8" />
                <path d="M8 12l4-4 4 4" />
              </svg>
            </ToolbarButton>
          </div>
        )}

        {/* Lists */}
        <div className="mr-1 flex shrink-0 items-center border-r border-slate-200 pr-1">
          <ToolbarButton
            onClick={() => execCommand("insertUnorderedList")}
            title={tr("bullets")}
          >
            <PiListBullets className="size-4.5" />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => execCommand("insertOrderedList")}
            title={tr("numbers")}
          >
            <span className="text-[15px] font-semibold">1.</span>
          </ToolbarButton>
        </div>

        {/* Highlight & Text color */}
        <div className="flex items-center gap-0.5">
          <button
            ref={highlightBtnRef}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={toggleHighlight}
            title={tr("highlight")}
            className={`grid size-9 shrink-0 place-items-center rounded-lg text-lg transition-colors ${
              showHighlight ? "bg-ice text-blue-700" : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <svg
              className="size-4.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
          </button>
          <button
            ref={textColorBtnRef}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={toggleTextColor}
            title={tr("color")}
            className={`grid size-9 shrink-0 place-items-center rounded-lg text-lg transition-colors ${
              showTextColor ? "bg-ice text-blue-700" : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <svg
              className="size-4.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 18h14" />
              <path d="M8 18l4-12 4 12" />
              <path d="M9.5 14h5" />
            </svg>
          </button>
        </div>
      </div>

      {/* Highlight popup (rendered outside toolbar to avoid overflow clip) */}
      {showHighlight && (
        <div
          ref={highlightRef}
          className="fixed z-50 flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-2 shadow-float"
          style={{ top: highlightPos.top, left: Math.max(8, Math.min(highlightPos.left, window.innerWidth - 340)) }}
        >
          {highlightColors.map((h) => (
            <button
              key={h.color}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyHighlight(h.color)}
              title={tr(h.label)}
              className="size-8 rounded-lg border border-slate-300 hover:ring-2 hover:ring-slate-300"
              style={{ backgroundColor: h.color }}
            />
          ))}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyHighlight("transparent")}
            title={tr("noHighlight")}
            className="size-8 rounded-lg border border-slate-300 hover:ring-2 hover:ring-slate-300 flex items-center justify-center bg-white"
          >
            <svg
              className="w-3.5 h-3.5 text-red-700"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setShowHighlight(false);
              setColorPickerModal("highlight");
            }}
            title={tr("custom")}
            className="size-8 rounded-lg border border-slate-300 bg-[conic-gradient(#e11d48,#eab308,#16a34a,#2563eb,#e11d48)] hover:ring-2 hover:ring-slate-300"
          ></button>
        </div>
      )}

      {/* Text color popup */}
      {showTextColor && (
        <div
          ref={textColorRef}
          className="fixed z-50 flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-2 shadow-float"
          style={{ top: textColorPos.top, left: Math.max(8, Math.min(textColorPos.left, window.innerWidth - 340)) }}
        >
          {textColors.map((tc) => (
            <button
              key={tc.color}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyTextColor(tc.color)}
              title={tr(tc.label)}
              className="size-8 rounded-lg border border-slate-300 hover:ring-2 hover:ring-slate-300 flex items-center justify-center"
              style={{ backgroundColor: tc.color }}
            >
              <span
                className="text-sm font-bold"
                style={{ color: tc.color === "#000000" ? "#fff" : "#fff" }}
              >
                A
              </span>
            </button>
          ))}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyTextColor("#1f2937")}
            title={tr("noColor")}
            className="size-8 rounded-lg border border-slate-300 hover:ring-2 hover:ring-slate-300 flex items-center justify-center bg-white"
          >
            <svg
              className="w-3.5 h-3.5 text-red-700"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setShowTextColor(false);
              setColorPickerModal("textColor");
            }}
            title={tr("custom")}
            className="size-8 rounded-lg border border-slate-300 bg-[conic-gradient(#e11d48,#eab308,#16a34a,#2563eb,#e11d48)] hover:ring-2 hover:ring-slate-300"
          ></button>
        </div>
      )}

      {colorPickerModal && (
        <Dialog
          title={tr(colorPickerModal === "highlight" ? "highlight" : "color")}
          onClose={() => setColorPickerModal(null)}
          footer={
            <button
              type="button"
              className={buttonClass()}
              onClick={() => {
                if (colorPickerModal === "highlight") applyHighlight(customHighlightColor);
                else applyTextColor(customTextColor);
                setColorPickerModal(null);
              }}
            >
              {tr("apply")}
            </button>
          }
        >
          <HexColorPicker
            style={{ width: "100%" }}
            color={colorPickerModal === "highlight" ? customHighlightColor : customTextColor}
            onChange={colorPickerModal === "highlight" ? setCustomHighlightColor : setCustomTextColor}
          />
        </Dialog>
      )}

      {/* Editor */}
      <div className={`flex-1 ${editorAlignClass}`}>
        <div
          ref={editorRef}
          contentEditable
          onInput={handleInput}
          onSelect={handleSelectionChange}
          onKeyUp={handleSelectionChange}
          onMouseUp={handleSelectionChange}
          className="w-full text-wrap min-h-[80px] p-2 outline-none rounded-lg text-[17px] leading-[1.7] text-slate-900 max-w-none
            *:my-1 [&_ul]:ml-6 [&_ul]:list-disc [&_ol]:ml-6 [&_ol]:list-decimal [&_li]:marker:text-blue-700
            focus:bg-slate-50 empty:before:content-[attr(data-placeholder)] empty:before:text-slate-500
            cursor-text"
          data-placeholder={tr("placeholder")}
          suppressContentEditableWarning
        />
      </div>
    </div>
  );
}
