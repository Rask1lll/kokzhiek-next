import type { WidgetData } from "@/entities/block";

export type GlossaryTextData = { content: string; wordIds: string[] };

export function readGlossaryText(data: WidgetData | undefined): GlossaryTextData {
  const value = (data ?? {}) as Partial<GlossaryTextData>;
  return { content: value.content || "", wordIds: value.wordIds || [] };
}

const WORD = "data-glossary-word";

/** id слов словаря, на которые есть ссылки в тексте */
export function collectWordIds(html: string): string[] {
  const root = document.createElement("template");
  root.innerHTML = html;
  return Array.from(root.content.querySelectorAll(`[${WORD}]`), (el) => el.getAttribute(WORD) ?? "").filter(Boolean);
}

/** Превращает выделенный кусок текста в ссылку на слово словаря */
export function linkWord(range: Range, wordId: string) {
  const span = document.createElement("span");
  span.setAttribute(WORD, wordId);
  span.className = "glossary-word cursor-pointer underline decoration-dotted decoration-blue-700 text-blue-700";
  span.appendChild(range.extractContents());
  range.insertNode(span);
}

/** Убирает ссылки на слово, сам текст остаётся */
export function unlinkWord(editor: HTMLElement, wordId: string) {
  editor.querySelectorAll(`[${WORD}="${CSS.escape(wordId)}"]`).forEach((el) => el.replaceWith(el.textContent ?? ""));
}
