import { useEffect, useRef, useState } from "react";

const FORMATS = ["bold", "italic", "underline", "justifyLeft", "justifyCenter", "justifyRight"];

export type RichText = ReturnType<typeof useRichText>;

/** Редактируемый HTML: содержимое живёт в DOM, наружу уходит при каждой правке */
export function useRichText(value: string, onChange: (html: string) => void) {
  const editorRef = useRef<HTMLDivElement>(null);
  const sentHtml = useRef<string | null>(null);
  const [activeFormats, setActiveFormats] = useState<string[]>([]);

  // Свой же текст обратно не вставляем: курсор прыгнул бы в начало
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || !value || value === sentHtml.current) return;
    if (editor.innerHTML !== value) editor.innerHTML = value;
  }, [value]);

  const emit = () => {
    if (!editorRef.current) return;
    sentHtml.current = editorRef.current.innerHTML;
    onChange(sentHtml.current);
  };

  const readFormats = () => setActiveFormats(FORMATS.filter((format) => document.queryCommandState(format)));

  const exec = (command: string, argument?: string) => {
    document.execCommand(command, false, argument);
    editorRef.current?.focus();
    readFormats();
    emit();
  };

  const setFontSize = (className: string) => {
    const selection = window.getSelection();
    if (!selection?.rangeCount || selection.isCollapsed) return;
    const range = selection.getRangeAt(0);
    const span = document.createElement("span");
    span.className = className;
    span.appendChild(range.extractContents());
    range.insertNode(span);
    selection.selectAllChildren(span);
    emit();
  };

  return {
    editorRef,
    activeFormats,
    exec,
    emit,
    setFontSize,
    editorProps: {
      contentEditable: true,
      suppressContentEditableWarning: true,
      onInput: emit,
      onSelect: readFormats,
      onKeyUp: readFormats,
      onMouseUp: readFormats,
    },
  };
}
