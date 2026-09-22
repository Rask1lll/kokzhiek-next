"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { SortableContext, verticalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { Section, Chapter } from "@/app/types/chapter";
import ChapterCard from "./ChapterCard";
import { PresenceUser } from "@/app/hooks/useChapterPresence";
import { buttonClass } from "@/app/components/ui/button";
import { PiCaretDown, PiDotsSixVerticalBold, PiPencilSimple, PiPlus, PiTrash } from "react-icons/pi";

type SectionCardProps = {
  section: Section;
  bookId: string;
  isBookOwner?: boolean;
  onDeleteChapter?: (chapterId: string) => Promise<void>;
  onEditSection?: (sectionId: string) => void;
  onDeleteSection?: (sectionId: string) => void;
  onAddChapter?: (sectionId: string) => void;
  isChapterOccupied?: (chapterId: string) => boolean;
  getChapterUsers?: (chapterId: string) => PresenceUser[];
  chapterNumber?: (chapterId: number) => number;
  dragHandleProps?: Record<string, unknown>;
};

// Sortable chapter inside section
export function SortableChapterInSection({
  chapter,
  bookId,
  isBookOwner,
  onDeleteChapter,
  isChapterOccupied,
  getChapterUsers,
  chapterNumber,
}: {
  chapter: Chapter;
  bookId: string;
  isBookOwner: boolean;
  onDeleteChapter?: (chapterId: string) => Promise<void>;
  isChapterOccupied?: (chapterId: string) => boolean;
  getChapterUsers?: (chapterId: string) => PresenceUser[];
  chapterNumber?: (chapterId: number) => number;
}) {
  const chapterId = String(chapter.id);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `ch-${chapter.id}`,
    disabled: !isBookOwner,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  };

  const occupied = isChapterOccupied?.(chapterId) ?? false;
  const users = getChapterUsers?.(chapterId) ?? [];

  return (
    <div ref={setNodeRef} style={style}>
      <ChapterCard
        chapterId={chapterId}
        title={chapter.title}
        bookid={bookId}
        number={chapterNumber?.(chapter.id)}
        onDelete={isBookOwner ? onDeleteChapter : undefined}
        isOccupied={occupied}
        occupiedBy={users}
        canEdit={isBookOwner}
        dragHandleProps={isBookOwner ? { ...attributes, ...listeners } : undefined}
      />
    </div>
  );
}

export default function SectionCard({
  section,
  bookId,
  isBookOwner = false,
  onDeleteChapter,
  onEditSection,
  onDeleteSection,
  onAddChapter,
  isChapterOccupied,
  getChapterUsers,
  chapterNumber,
  dragHandleProps,
}: SectionCardProps) {
  const t = useTranslations("chapters");
  const [isExpanded, setIsExpanded] = useState(true);

  const chapterIds = section.chapters.map((c) => `ch-${c.id}`);

  // Droppable zone so empty sections can accept chapters
  const { setNodeRef: setDroppableRef } = useDroppable({
    id: `section-drop-${section.id}`,
    data: { type: "section", sectionId: section.id },
  });

  return (
    <div className="bg-white">
      <div className="relative flex min-h-14 items-center gap-3 border-b border-slate-200 px-3 py-2">
        {dragHandleProps && (
          <button
            type="button"
            {...dragHandleProps}
            aria-label={`${t("drag")}: ${section.title}`}
            className="relative z-10 -ml-3 grid h-10 w-7 shrink-0 cursor-grab touch-none place-items-center rounded-md text-slate-400 hover:text-slate-700 active:cursor-grabbing"
          >
            <PiDotsSixVerticalBold className="size-5" />
          </button>
        )}
        <h3 className="min-w-0 flex-1">
          <button
            type="button"
            aria-expanded={isExpanded}
            onClick={() => setIsExpanded((v) => !v)}
            className="flex w-full items-center gap-3 text-left after:absolute after:inset-0 after:rounded-2xl"
          >
            <PiCaretDown
              className={`size-5 shrink-0 text-blue-700 transition-transform ${isExpanded ? "" : "-rotate-90"}`}
            />
            <span className="min-w-0">
              <span className="line-clamp-2 text-lg font-semibold leading-snug">{section.title}</span>
              <span className="block text-sm text-slate-600">
                {t("chapterCount", { count: section.chapters.length })}
              </span>
            </span>
          </button>
        </h3>
        {isBookOwner && (
          <span className="relative z-10 -mr-2 flex">
            <button
              type="button"
              title={t("renameSection")}
              aria-label={`${t("renameSection")}: ${section.title}`}
              onClick={() => onEditSection?.(String(section.id))}
              className={buttonClass("ghost", "icon", "!text-slate-500 hover:!text-slate-900")}
            >
              <PiPencilSimple />
            </button>
            <button
              type="button"
              title={t("deleteSection")}
              aria-label={`${t("deleteSection")}: ${section.title}`}
              onClick={() => onDeleteSection?.(String(section.id))}
              className={buttonClass("dangerGhost", "icon")}
            >
              <PiTrash />
            </button>
          </span>
        )}
      </div>

      {isExpanded && (
        <div ref={setDroppableRef} className="min-h-10 pb-2 pt-2 sm:pl-5">
          <SortableContext items={chapterIds} strategy={verticalListSortingStrategy}>
            {section.chapters.map((chapter) => (
              <SortableChapterInSection
                key={chapter.id}
                chapter={chapter}
                bookId={bookId}
                isBookOwner={isBookOwner}
                onDeleteChapter={onDeleteChapter}
                isChapterOccupied={isChapterOccupied}
                getChapterUsers={getChapterUsers}
                chapterNumber={chapterNumber}
              />
            ))}
          </SortableContext>

          {section.chapters.length === 0 && <p className="px-2 py-3 text-sm text-slate-600">{t("emptySection")}</p>}

          {isBookOwner && (
            <button
              type="button"
              onClick={() => onAddChapter?.(String(section.id))}
              className={buttonClass("ghost", "md", "!text-blue-700 hover:!bg-ice")}
            >
              <PiPlus className="size-5" />
              {t("add")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
