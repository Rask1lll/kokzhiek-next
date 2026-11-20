import { WIDGET_TYPES } from "../../shared/constants.js";
import { notFound } from "../../shared/errors.js";
import type { Locale } from "../../shared/i18n.js";
import { bookWithContent } from "../books/index.js";
import { chaptersInReadingOrder } from "../outline/index.js";
import { chapterBlocks } from "./blocks.service.js";

/** Всё, что нужно странице главы. Без chapterId открывается первая глава книги. */
export async function constructorState(bookId: number, chapterId: number | null, locale: Locale) {
  const list = await chaptersInReadingOrder(bookId);
  const index = chapterId === null ? 0 : list.findIndex((c) => c.id === chapterId);
  if (chapterId !== null && index === -1) throw notFound();
  const current = list[index] ?? null;
  return {
    book: await bookWithContent(bookId, locale),
    current_chapter: current,
    prev_chapter: list[index - 1] ?? null,
    next_chapter: list[index + 1] ?? null,
    blocks: current ? await chapterBlocks(current.id) : [],
    available_widget_types: WIDGET_TYPES,
  };
}
