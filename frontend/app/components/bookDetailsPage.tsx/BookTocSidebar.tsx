"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Section, Chapter } from "@/app/types/chapter";
import { PiCaretDown } from "react-icons/pi";
import { Dialog } from "@/app/components/ui/Dialog";
import { readingOrder } from "@/app/libs/chapterOrder";
import { useTocStore } from "@/app/store/tocStore";

export const STORAGE_KEY_OPEN = "kokzhiek-book-toc-sidebar-open";
const STORAGE_KEY_CLOSED_SECTIONS = "kokzhiek-book-toc-closed-sections";

// То же правило, что на странице книги (ChaptersContainer): разделы и главы без раздела в одном списке по order
type TocItem =
  | { type: "section"; order: number; section: Section }
  | { type: "chapter"; order: number; chapter: Chapter };

type BookTocSidebarProps = {
  bookId: string;
  sections: Section[];
  standaloneChapters: Chapter[];
  currentChapterId?: string | null;
  canEdit?: boolean;
};

export default function BookTocSidebar({
  bookId,
  sections,
  standaloneChapters,
  currentChapterId = null,
  canEdit = false,
}: BookTocSidebarProps) {
  const t = useTranslations("chapters");
  const { isOpen, isDrawerOpen, setOpen, setDrawer } = useTocStore();

  // Восстанавливаем открыт/закрыт сайдбар из localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_OPEN);
      if (stored !== null) {
        setOpen(JSON.parse(stored));
      }
    } catch {
      // ignore
    }
    return () => setDrawer(false);
  }, [setOpen, setDrawer]);

  const sortedContentItems = useMemo<TocItem[]>(
    () =>
      [
        ...sections.map((s) => ({
          type: "section" as const,
          order: s.order ?? 0,
          section: s,
        })),
        ...standaloneChapters.map((c) => ({
          type: "chapter" as const,
          order: c.order ?? 0,
          chapter: c,
        })),
      ].sort((a, b) => a.order - b.order),
    [sections, standaloneChapters]
  );

  const [closedSectionIds, setClosedSectionIds] = useState<Set<number>>(() => new Set());

  // По умолчанию все разделы развёрнуты; восстанавливаем из localStorage только список свёрнутых
  useEffect(() => {
    if (sections.length === 0) return;
    try {
      const stored = localStorage.getItem(STORAGE_KEY_CLOSED_SECTIONS);
      if (stored !== null) {
        const ids = JSON.parse(stored) as number[];
        const valid = new Set(ids.filter((id) => sections.some((s) => s.id === id)));
        setClosedSectionIds(valid);
        return;
      }
    } catch {
      // ignore
    }
    setClosedSectionIds(new Set());
  }, [sections]);

  const toggleSection = (sectionId: number) => {
    setClosedSectionIds((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) {
        next.delete(sectionId);
      } else {
        next.add(sectionId);
      }
      try {
        localStorage.setItem(STORAGE_KEY_CLOSED_SECTIONS, JSON.stringify([...next]));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const numbers = readingOrder(sections, standaloneChapters).map((c) => c.id);
  const isSectionExpanded = (sectionId: number) => !closedSectionIds.has(sectionId);

  const chapterHref = (chapterId: number) =>
    canEdit
      ? `/books/book/chapter?chapter=${chapterId}&book=${bookId}&edit=1`
      : `/books/book/chapter?chapter=${chapterId}&book=${bookId}`;

  const isCurrentChapter = (chapterId: number) =>
    currentChapterId !== null && currentChapterId !== undefined && String(chapterId) === currentChapterId;

  const renderChapter = (chapter: Chapter) => (
    <Link
      key={chapter.id}
      href={chapterHref(chapter.id)}
      onClick={() => setDrawer(false)}
      aria-current={isCurrentChapter(chapter.id) ? "page" : undefined}
      className={`flex items-baseline gap-3 rounded-[10px] px-3 py-2 text-[15px] leading-snug transition-colors ${
        isCurrentChapter(chapter.id)
          ? "bg-ice font-semibold text-blue-800"
          : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
      }`}
    >
      <span>{chapter.title}</span>
      <span className={`ml-auto shrink-0 tabular-nums ${isCurrentChapter(chapter.id) ? "text-blue-800" : "text-slate-500"}`}>
        {numbers.indexOf(chapter.id) + 1}
      </span>
    </Link>
  );

  const list =
    sortedContentItems.length === 0 ? (
      <p className="px-3 text-sm text-slate-600">{t("empty")}</p>
    ) : (
      <nav aria-label={t("title")} className="space-y-1">
        {sortedContentItems.map((item) => {
          if (item.type === "chapter") return renderChapter(item.chapter);
          const { section } = item;
          const isExpanded = isSectionExpanded(section.id);
          return (
            <div key={`section-${section.id}`} className="pb-2">
              <button
                type="button"
                aria-expanded={isExpanded}
                onClick={() => toggleSection(section.id)}
                className="flex w-full items-start gap-2 rounded-[10px] px-3 py-2 text-left text-[15px] font-semibold leading-snug text-slate-900 hover:bg-slate-100"
              >
                <PiCaretDown className={`mt-0.5 size-4 shrink-0 text-slate-500 transition-transform ${isExpanded ? "" : "-rotate-90"}`} />
                {section.title}
              </button>
              {isExpanded && (
                <div className="ml-4 mt-0.5 space-y-0.5 border-l border-slate-200 pl-2">
                  {[...section.chapters].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).map(renderChapter)}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    );

  return (
    <>
      {isOpen && (
        <aside className="hidden w-72 shrink-0 lg:block print:!hidden">
          <div className="chapter-scrollbar sticky top-16 max-h-[calc(100dvh-64px)] overflow-y-auto px-5 py-12">{list}</div>
        </aside>
      )}
      {isDrawerOpen && (
        <Dialog title={t("title")} onClose={() => setDrawer(false)}>
          <div className="-mx-3">{list}</div>
        </Dialog>
      )}
    </>
  );
}
