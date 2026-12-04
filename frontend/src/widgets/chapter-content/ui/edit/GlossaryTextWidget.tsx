"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { PiBookOpen, PiPencilSimple, PiTrash } from "react-icons/pi";
import { createGlossaryWord, deleteGlossaryWord, type GlossaryWord, updateGlossaryWord, useGlossary } from "@/entities/glossary";
import { confirmDelete, showError } from "@/shared/lib/dialogs";
import { useSearchParams } from "@/shared/lib/navigation";
import { buttonClass } from "@/shared/ui/button";
import { collectWordIds, type GlossaryTextData, linkWord, unlinkWord } from "../../lib/glossaryText";
import { useRichText } from "../../model/useRichText";
import { GlossaryWordDialog } from "./GlossaryWordDialog";
import { RichTextToolbar } from "./RichTextToolbar";
import { ToolbarButton, ToolbarGroup } from "./ToolbarButton";

type GlossaryTextWidgetProps = {
  value: GlossaryTextData;
  onChange: (value: GlossaryTextData) => void;
};

/** Текст, где слова можно связать со словарём книги */
export function GlossaryTextWidget({ value, onChange }: GlossaryTextWidgetProps) {
  const t = useTranslations("glossary");
  const bookId = useSearchParams().get("book");
  const { editorRef, ...editor } = useRichText(value.content, (content) => onChange({ content, wordIds: collectWordIds(content) }));
  const { words, reload } = useGlossary(bookId);
  /** Слово в окне: у нового ещё нет id */
  const [editing, setEditing] = useState<(Omit<GlossaryWord, "id"> & { id?: string }) | null>(null);
  const selectedRange = useRef<Range | null>(null);

  const startNewWord = () => {
    const selection = window.getSelection();
    const word = selection?.toString().trim();
    if (!selection?.rangeCount || !word) return showError(t("selectWord"));
    // Пока открыто окно, выделен уже его текст, поэтому место в тексте запоминаем
    selectedRange.current = selection.getRangeAt(0).cloneRange();
    setEditing({ word, translation: "" });
  };

  const saveWord = async (word: string, translation: string) => {
    if (!bookId) return;
    const result = editing?.id
      ? await updateGlossaryWord(bookId, editing.id, { word, translation })
      : await createGlossaryWord(bookId, { word, translation });
    if (!result.success) return showError(result.message);

    const range = selectedRange.current;
    if (!editing?.id && range && editorRef.current?.contains(range.commonAncestorContainer)) {
      linkWord(range, result.data.id);
      window.getSelection()?.removeAllRanges();
      editor.emit();
    }
    selectedRange.current = null;
    setEditing(null);
    await reload();
  };

  const removeWord = async (id: string) => {
    if (!bookId || !(await confirmDelete(t("confirmDeleteWord")))) return;
    const result = await deleteGlossaryWord(bookId, id);
    if (!result.success) return showError(result.message);
    if (editorRef.current) unlinkWord(editorRef.current, id);
    editor.emit();
    await reload();
  };

  return (
    <div className="relative w-full">
      <RichTextToolbar editor={editor}>
        <ToolbarGroup>
          <ToolbarButton onClick={startNewWord} title={t("addWord")}>
            <PiBookOpen className="size-4.5" />
          </ToolbarButton>
        </ToolbarGroup>
      </RichTextToolbar>

      <div
        ref={editorRef}
        {...editor.editorProps}
        className="w-full text-wrap wrap-anywhere min-h-[80px] outline-none rounded-lg text-[17px] leading-[1.7] text-slate-900 max-w-none
          *:my-1 [&_ul]:ml-6 [&_ul]:list-disc [&_ol]:ml-6 [&_ol]:list-decimal [&_li]:marker:text-blue-700
          [&_.glossary-word]:underline [&_.glossary-word]:decoration-dotted [&_.glossary-word]:decoration-blue-700 [&_.glossary-word]:text-blue-700 [&_.glossary-word]:cursor-pointer
          focus:bg-slate-50 empty:before:content-[attr(data-placeholder)] empty:before:text-slate-500"
        data-placeholder={t("enterText")}
      />

      {editing && (
        <GlossaryWordDialog
          word={editing.word}
          translation={editing.translation}
          isNew={!editing.id}
          onSave={saveWord}
          onClose={() => setEditing(null)}
        />
      )}

      {words && words.length > 0 && (
        <div className="mt-3 rounded-xl bg-slate-50 p-3">
          <h4 className="px-1 text-sm font-medium text-slate-700">{t("glossaryWords")}</h4>
          <ul className="mt-1">
            {words.map((word) => (
              <li key={word.id} className="flex items-center gap-2 px-1 text-[15px]">
                <span className="min-w-0 flex-1 wrap-anywhere">
                  <span className="font-semibold">{word.word}</span> <span className="text-slate-600">{word.translation}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setEditing(word)}
                  title={t("edit")}
                  aria-label={`${t("edit")}: ${word.word}`}
                  className={buttonClass("ghost", "icon")}
                >
                  <PiPencilSimple />
                </button>
                <button
                  type="button"
                  onClick={() => removeWord(word.id)}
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
