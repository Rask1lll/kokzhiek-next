import type { Chapter, ContentOrderItem, Section } from "@/entities/chapter";

export type BookContent = { sections: Section[]; chapters: Chapter[] };

type ContentEntry =
  | { type: "section"; id: string; order: number; data: Section }
  | { type: "chapter"; id: string; order: number; data: Chapter };

/** Невидимая цель вокруг раздела: на неё бросают главу, чтобы положить её рядом с разделом, а не внутрь */
type Ghost = { type: "ghost"; id: string };
export type ContentItem = ContentEntry | Ghost;

export const sectionKey = (id: number) => `section-${id}`;
export const chapterKey = (id: number) => `ch-${id}`;
export const sectionDropKey = (id: number) => `section-drop-${id}`;

const idAfter = (key: string, prefix: string) => (key.startsWith(prefix) ? Number(key.slice(prefix.length)) : null);

export const chapterIdOf = (key: string) => idAfter(key, "ch-");
export const sectionIdOf = (key: string) => idAfter(key, "section-drop-") ?? idAfter(key, "section-");

export const allChapters = ({ sections, chapters }: BookContent) => [...chapters, ...sections.flatMap((s) => s.chapters)];

const sortedEntries = ({ sections, chapters }: BookContent): ContentEntry[] =>
  [
    ...sections.map((s) => ({ type: "section" as const, id: sectionKey(s.id), order: s.order ?? 0, data: s })),
    ...chapters.map((c) => ({ type: "chapter" as const, id: chapterKey(c.id), order: c.order ?? 0, data: c })),
  ].sort((a, b) => a.order - b.order);

/** Разделы и главы без раздела одним списком, вокруг разделов стоят невидимые цели */
export const contentItems = (content: BookContent): ContentItem[] =>
  sortedEntries(content).flatMap((entry): ContentItem[] =>
    entry.type === "section"
      ? [
          { type: "ghost", id: `ghost-before-${entry.data.id}` },
          entry,
          { type: "ghost", id: `ghost-after-${entry.data.id}` },
        ]
      : [entry]
  );

export const contentOrder = (content: BookContent): ContentOrderItem[] =>
  sortedEntries(content).map((entry, order) =>
    entry.type === "section"
      ? {
          type: "section",
          id: entry.data.id,
          order,
          chapters: entry.data.chapters.map((c, i) => ({ id: c.id, order: c.order ?? i })),
        }
      : { type: "chapter", id: entry.data.id, order }
  );

/** Раздел главы, null для главы без раздела, undefined если такой главы нет */
export function sectionIdOfChapter({ sections, chapters }: BookContent, chapterId: number): number | null | undefined {
  const section = sections.find((s) => s.chapters.some((c) => c.id === chapterId));
  if (section) return section.id;
  return chapters.some((c) => c.id === chapterId) ? null : undefined;
}

/** Над чем висит глава: id раздела, null вне разделов, undefined если цель неизвестна */
export function sectionIdUnder(content: BookContent, overKey: string): number | null | undefined {
  const chapterId = chapterIdOf(overKey);
  return chapterId === null ? sectionIdOf(overKey) : sectionIdOfChapter(content, chapterId);
}

/** Лежит ли элемент на верхнем уровне книги, а не внутри раздела */
export function isTopLevel(content: BookContent, key: string): boolean {
  const chapterId = chapterIdOf(key);
  if (chapterId !== null) return sectionIdOfChapter(content, chapterId) === null;
  return key.startsWith("section-") || key.startsWith("ghost-");
}

/** Переносит главу в раздел или из него. Возвращает null, если переносить нечего или некуда */
export function moveChapter(
  content: BookContent,
  chapterId: number,
  toSectionId: number | null,
  overKey: string
): BookContent | null {
  const chapter = allChapters(content).find((c) => c.id === chapterId);
  if (!chapter) return null;

  const sections = content.sections.map((s) => ({ ...s, chapters: s.chapters.filter((c) => c.id !== chapterId) }));
  const chapters = content.chapters.filter((c) => c.id !== chapterId);

  if (toSectionId === null) {
    // Вне раздела глава сначала встаёт в конец, точное место определится при отпускании
    const lastOrder = Math.max(0, ...chapters.map((c) => c.order ?? 0), ...sections.map((s) => s.order ?? 0));
    return { sections, chapters: [...chapters, { ...chapter, section_id: null, order: lastOrder + 1 }] };
  }

  const target = sections.find((s) => s.id === toSectionId);
  if (!target) return null;
  const overIndex = target.chapters.findIndex((c) => chapterKey(c.id) === overKey);
  target.chapters.splice(overIndex === -1 ? target.chapters.length : overIndex, 0, {
    ...chapter,
    section_id: toSectionId,
  });
  return { sections, chapters };
}

const move = <T>(items: T[], from: number, to: number): T[] => {
  const result = [...items];
  result.splice(to, 0, ...result.splice(from, 1));
  return result;
};

/** Меняет порядок после отпускания: на верхнем уровне или внутри одного раздела. null, если порядок прежний */
export function reorder(content: BookContent, activeKey: string, overKey: string): BookContent | null {
  if (isTopLevel(content, activeKey) && isTopLevel(content, overKey)) {
    const keys = contentItems(content).map((item) => item.id);
    const [from, to] = [keys.indexOf(activeKey), keys.indexOf(overKey)];
    if (from === -1 || to === -1 || from === to) return null;

    const moved = move(keys, from, to);
    return {
      sections: content.sections.map((s) => ({ ...s, order: moved.indexOf(sectionKey(s.id)) })),
      chapters: content.chapters.map((c) => ({ ...c, order: moved.indexOf(chapterKey(c.id)) })),
    };
  }

  const [chapterId, overId] = [chapterIdOf(activeKey), chapterIdOf(overKey)];
  if (chapterId === null || overId === null) return null;
  const section = content.sections.find((s) => s.chapters.some((c) => c.id === chapterId));
  if (!section?.chapters.some((c) => c.id === overId)) return null;

  const ids = section.chapters.map((c) => c.id);
  const chapters = move(section.chapters, ids.indexOf(chapterId), ids.indexOf(overId)).map((c, order) => ({ ...c, order }));
  return { ...content, sections: content.sections.map((s) => (s.id === section.id ? { ...s, chapters } : s)) };
}
