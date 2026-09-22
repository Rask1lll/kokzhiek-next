import type { Chapter, Section } from "@/app/types/chapter";

const byOrder = (a: { order?: number }, b: { order?: number }) => (a.order ?? 0) - (b.order ?? 0);

/** Главы в том порядке, в каком их читают: разделы и отдельные главы вперемешку */
export function readingOrder(sections: Section[], chapters: Chapter[]): Chapter[] {
  return [
    ...sections.map((s) => ({ order: s.order, chapters: [...s.chapters].sort(byOrder) })),
    ...chapters.map((c) => ({ order: c.order, chapters: [c] })),
  ]
    .sort(byOrder)
    .flatMap((item) => item.chapters);
}
