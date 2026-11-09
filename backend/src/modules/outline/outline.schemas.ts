import { z } from "zod";
import { id, orderList, position, title } from "../../shared/schemas.js";

export const sectionInput = z.object({ title });

export const chapterInput = z.object({ title, section_id: id.nullish() });
export type ChapterInput = z.output<typeof chapterInput>;

export const chapterPatch = z.object({ title: title.optional(), section_id: id.nullish() });
export type ChapterPatch = z.output<typeof chapterPatch>;

/** Порядок всей книги: разделы со своими главами и главы без раздела. */
export const contentOrder = z
  .array(
    z.discriminatedUnion("type", [
      z.object({ type: z.literal("section"), id, order: position, chapters: orderList.optional() }),
      z.object({ type: z.literal("chapter"), id, order: position }),
    ]),
  )
  .max(5000);
export type ContentOrder = z.output<typeof contentOrder>;
