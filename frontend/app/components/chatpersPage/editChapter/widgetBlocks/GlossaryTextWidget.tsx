"use client";

import { useRef, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { HexColorPicker } from "react-colorful";
import { Dialog } from "@/app/components/ui/Dialog";
import { buttonClass } from "@/app/components/ui/button";
import { GlossaryTextWidgetData } from "@/app/types/glossary";
import {
  getBookGlossary,
  createGlossaryWord,
  updateGlossaryWord,
  deleteGlossaryWord,
} from "@/app/services/book/glossaryApi";
import { GlossaryWord } from "@/app/types/glossary";
import { PiBookOpen, PiListBullets, PiPencilSimple, PiTextAlignCenter, PiTextAlignLeft, PiTextAlignRight, PiTextB, PiTextItalic, PiTextUnderline, PiTrash } from "react-icons/pi";
import { TextField } from "@/app/components/ui/fields";
import { confirmDelete, showError } from "@/app/libs/dialogs";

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

type GlossaryTextWidgetProps = {
  value: GlossaryTextWidgetData;
  onChange: (value: GlossaryTextWidgetData) => void;
};

type FontSize = "small" | "normal" | "large" | "xlarge";

const fontSizes: { label: string; value: FontSize; class: string }[] = [
  { label: "S", value: "small", class: "text-sm" },
  { label: "M", value: "normal", class: "text-base" },
  { label: "L", value: "large", class: "text-lg" },
  { label: "XL", value: "xlarge", class: "text-xl" },
];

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

export default function GlossaryTextWidget({
  value,
  onChange,
}: GlossaryTextWidgetProps) {
  const t = useTranslations("glossary");
  const tr = useTranslations("richText");
  const editorRef = useRef<HTMLDivElement>(null);
  const [activeFormats, setActiveFormats] = useState<Set<string>>(new Set());
  const [glossaryWords, setGlossaryWords] = useState<GlossaryWord[]>([]);
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [showWordModal, setShowWordModal] = useState(false);
  const [wordText, setWordText] = useState("");
  const [wordTranslation, setWordTranslation] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showHighlight, setShowHighlight] = useState(false);
  const savedRangeRef = useRef<Range | null>(null);
  const highlightRef = useRef<HTMLDivElement>(null);
  const highlightBtnRef = useRef<HTMLButtonElement>(null);
  const [highlightPos, setHighlightPos] = useState({ top: 0, left: 0 });
  const [showTextColor, setShowTextColor] = useState(false);
  const textColorRef = useRef<HTMLDivElement>(null);
  const textColorBtnRef = useRef<HTMLButtonElement>(null);
  const [textColorPos, setTextColorPos] = useState({ top: 0, left: 0 });
  const savedColorSelectionRef = useRef<Range | null>(null);
  const skipSyncRef = useRef(false);
  const [customHighlightColor, setCustomHighlightColor] = useState("#FEF08A");
  const [customTextColor, setCustomTextColor] = useState("#DC2626");
  const [colorPickerModal, setColorPickerModal] = useState<"highlight" | "textColor" | null>(null);
  const searchParams = useSearchParams();
  const bookId = searchParams.get("book");

  // Load glossary words
  useEffect(() => {
    if (!bookId) return;
    loadGlossary();
  }, [bookId]);

  const loadGlossary = async () => {
    if (!bookId) return;
    const response = await getBookGlossary(bookId);
    if (response.success && response.data) {
      setGlossaryWords(response.data);
    }
  };

  // Initialize content from value
  useEffect(() => {
    if (skipSyncRef.current) {
      skipSyncRef.current = false;
      return;
    }
    if (editorRef.current && value?.content && editorRef.current.innerHTML !== value.content) {
      editorRef.current.innerHTML = value.content;
    }
  }, [value?.content]);

  const handleInput = () => {
    if (!editorRef.current) return;

    skipSyncRef.current = true;

    // Extract wordIds from content
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = editorRef.current.innerHTML;
    const glossarySpans = tempDiv.querySelectorAll('[data-glossary-word]');
    const wordIds = Array.from(glossarySpans).map(
      (span) => (span as HTMLElement).getAttribute("data-glossary-word") || ""
    ).filter(Boolean);

    onChange({
      content: editorRef.current.innerHTML,
      wordIds,
    });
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
      if (highlightRef.current && !highlightRef.current.contains(e.target as Node)) {
        setShowHighlight(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showHighlight]);

  const saveColorSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedColorSelectionRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const restoreColorSelection = () => {
    if (savedColorSelectionRef.current) {
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(savedColorSelectionRef.current);
      }
    }
  };

  const toggleHighlight = () => {
    saveColorSelection();
    if (!showHighlight && highlightBtnRef.current) {
      const rect = highlightBtnRef.current.getBoundingClientRect();
      setHighlightPos({ top: rect.bottom + 4, left: rect.left });
    }
    setShowHighlight((v) => !v);
  };

  const applyHighlight = (color: string) => {
    restoreColorSelection();
    execCommand("hiliteColor", color);
    setShowHighlight(false);
    savedColorSelectionRef.current = null;
  };

  // Close text color popup on click outside
  useEffect(() => {
    if (!showTextColor) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (textColorRef.current && !textColorRef.current.contains(e.target as Node)) {
        setShowTextColor(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showTextColor]);

  const toggleTextColor = () => {
    saveColorSelection();
    if (!showTextColor && textColorBtnRef.current) {
      const rect = textColorBtnRef.current.getBoundingClientRect();
      setTextColorPos({ top: rect.bottom + 4, left: rect.left });
    }
    setShowTextColor((v) => !v);
  };

  const applyTextColor = (color: string) => {
    restoreColorSelection();
    execCommand("foreColor", color);
    setShowTextColor(false);
    savedColorSelectionRef.current = null;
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

  const handleAddGlossaryWord = () => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) {
      showError(t("selectWord"));
      return;
    }

    const range = selection.getRangeAt(0);
    if (range.collapsed) {
      showError(t("selectWord"));
      return;
    }

    const selectedText = range.toString().trim();
    if (!selectedText) {
      showError(t("selectWord"));
      return;
    }

    // Save the range before opening modal
    savedRangeRef.current = range.cloneRange();
    
    setWordText(selectedText);
    setWordTranslation("");
    setSelectedWord(null);
    setShowWordModal(true);
  };

  const closeWordModal = () => {
    setShowWordModal(false);
    setWordText("");
    setWordTranslation("");
    setSelectedWord(null);
  };

  const handleSaveWord = async () => {
    if (!wordText.trim() || !wordTranslation.trim() || !bookId) return;

    setIsLoading(true);
    try {
      let wordId: string;

      if (selectedWord) {
        // Update existing word
        const response = await updateGlossaryWord(bookId, selectedWord, {
          word: wordText.trim(),
          translation: wordTranslation.trim(),
        });
        if (!response.success) {
          showError(response.messages?.[0] || t("errorSavingWord"));
          return;
        }
        wordId = selectedWord;
      } else {
        // Create new word
        const response = await createGlossaryWord(
          bookId,
          wordText.trim(),
          wordTranslation.trim()
        );
        if (!response.success || !response.data) {
          showError(response.messages?.[0] || t("errorSavingWord"));
          return;
        }
        wordId = response.data.id;
      }

      // Берём выделение, запомненное до открытия окна: пока оно открыто, выделен уже его текст
      const range = selectedWord ? null : savedRangeRef.current;
      if (range && editorRef.current?.contains(range.commonAncestorContainer)) {
        const span = document.createElement("span");
        span.setAttribute("data-glossary-word", wordId);
        span.className = "glossary-word cursor-pointer underline decoration-dotted decoration-blue-700 text-blue-700";
        span.appendChild(range.extractContents());
        range.insertNode(span);
        window.getSelection()?.removeAllRanges();
      }
      savedRangeRef.current = null;

      await loadGlossary();
      handleInput();
      closeWordModal();
    } catch (error) {
      console.error("Failed to save word:", error);
      showError(t("errorSavingWord"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveGlossaryWord = async (wordId: string) => {
    if (!bookId) return;
    if (!(await confirmDelete(t("confirmDeleteWord")))) return;

    setIsLoading(true);
    try {
      const response = await deleteGlossaryWord(bookId, wordId);
      if (!response.success) {
        showError(response.messages?.[0] || t("errorDeletingWord"));
        return;
      }

      // Remove span from content
      if (editorRef.current) {
        const tempDiv = document.createElement("div");
        tempDiv.innerHTML = editorRef.current.innerHTML;
        const spans = tempDiv.querySelectorAll(`[data-glossary-word="${wordId}"]`);
        spans.forEach((span) => {
          const parent = span.parentNode;
          if (parent) {
            parent.replaceChild(document.createTextNode(span.textContent || ""), span);
          }
        });
        editorRef.current.innerHTML = tempDiv.innerHTML;
      }

      await loadGlossary();
      handleInput();
    } catch (error) {
      console.error("Failed to delete word:", error);
      showError(t("errorDeletingWord"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditGlossaryWord = (word: GlossaryWord) => {
    setWordText(word.word);
    setWordTranslation(word.translation);
    setSelectedWord(word.id);
    setShowWordModal(true);
  };

  return (
    <div className="relative w-full">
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
        <div className="mr-1 flex shrink-0 items-center border-r border-slate-200 pr-1">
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
            <svg className="size-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
            <svg className="size-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 18h14" />
              <path d="M8 18l4-12 4 12" />
              <path d="M9.5 14h5" />
            </svg>
          </button>
        </div>

        {/* Add glossary word */}
        <div className="flex items-center gap-0.5">
          <ToolbarButton
            onClick={handleAddGlossaryWord}
            title={t("addWord")}
          >
            <PiBookOpen className="size-4.5" />
          </ToolbarButton>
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
            <svg className="w-3.5 h-3.5 text-red-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => { setShowHighlight(false); setColorPickerModal("highlight"); }}
            title={tr("custom")}
            className="size-8 rounded-lg border border-slate-300 bg-[conic-gradient(#e11d48,#eab308,#16a34a,#2563eb,#e11d48)] hover:ring-2 hover:ring-slate-300"
          >
            
          </button>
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
              <span className="text-sm font-bold text-white">A</span>
            </button>
          ))}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyTextColor("#1f2937")}
            title={tr("noColor")}
            className="size-8 rounded-lg border border-slate-300 hover:ring-2 hover:ring-slate-300 flex items-center justify-center bg-white"
          >
            <svg className="w-3.5 h-3.5 text-red-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => { setShowTextColor(false); setColorPickerModal("textColor"); }}
            title={tr("custom")}
            className="size-8 rounded-lg border border-slate-300 bg-[conic-gradient(#e11d48,#eab308,#16a34a,#2563eb,#e11d48)] hover:ring-2 hover:ring-slate-300"
          >
            
          </button>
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
      <div
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        onSelect={handleSelectionChange}
        onKeyUp={handleSelectionChange}
        onMouseUp={handleSelectionChange}
        className="w-full text-wrap wrap-anywhere min-h-[80px] outline-none rounded-lg text-[17px] leading-[1.7] text-slate-900 max-w-none
          *:my-1 [&_ul]:ml-6 [&_ul]:list-disc [&_ol]:ml-6 [&_ol]:list-decimal [&_li]:marker:text-blue-700
          [&_.glossary-word]:underline [&_.glossary-word]:decoration-dotted [&_.glossary-word]:decoration-blue-700 [&_.glossary-word]:text-blue-700 [&_.glossary-word]:cursor-pointer
          focus:bg-slate-50 empty:before:content-[attr(data-placeholder)] empty:before:text-slate-500"
        data-placeholder={t("enterText")}
        suppressContentEditableWarning
      />

      {showWordModal && (
        <Dialog
          title={t(selectedWord ? "editWord" : "addWord")}
          onClose={closeWordModal}
          footer={
            <>
              <button type="button" onClick={closeWordModal} className={buttonClass("secondary")}>
                {t("cancel")}
              </button>
              <button
                type="button"
                onClick={handleSaveWord}
                disabled={isLoading || !wordText.trim() || !wordTranslation.trim()}
                className={buttonClass()}
              >
                {t(isLoading ? "saving" : "save")}
              </button>
            </>
          }
        >
          <div className="space-y-5">
            <TextField label={t("word")} value={wordText} onChange={(e) => setWordText(e.target.value)} disabled={!!selectedWord} />
            <TextField
              label={t("translation")}
              value={wordTranslation}
              onChange={(e) => setWordTranslation(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !isLoading && handleSaveWord()}
              autoFocus
            />
          </div>
        </Dialog>
      )}

      {glossaryWords.length > 0 && (
        <div className="mt-3 rounded-xl bg-slate-50 p-3">
          <h4 className="px-1 text-sm font-medium text-slate-700">{t("glossaryWords")}</h4>
          <ul className="mt-1">
            {glossaryWords.map((word) => (
              <li key={word.id} className="flex items-center gap-2 px-1 text-[15px]">
                <span className="min-w-0 flex-1 wrap-anywhere">
                  <span className="font-semibold">{word.word}</span> <span className="text-slate-600">{word.translation}</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleEditGlossaryWord(word)}
                  title={t("edit")}
                  aria-label={`${t("edit")}: ${word.word}`}
                  className={buttonClass("ghost", "icon")}
                >
                  <PiPencilSimple />
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveGlossaryWord(word.id)}
                  title={t("delete")}
                  aria-label={`${t("delete")}: ${word.word}`}
                  className={buttonClass("dangerGhost", "icon")}
                >
                  <PiTrash />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
