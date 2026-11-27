"use client";

import { useTranslations } from "next-intl";
import { DndContext, DragOverlay } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { PiFolderPlus, PiPlus } from "react-icons/pi";
import type { PresenceUser } from "@/features/chapter-presence";
import { CreateChapterModal, CreateSectionModal, EditSectionModal } from "@/features/manage-chapters";
import { readingOrder, useChapters, useChaptersStore, useSections } from "@/entities/chapter";
import { confirmDelete } from "@/shared/lib/dialogs";
import { useModalWindowStore } from "@/shared/lib/modal";
import { buttonClass } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { Mountains, OpenBook, QoshqarMuiz } from "@/shared/ui/mosaic";
import { allChapters, chapterIdOf, contentItems, sectionIdOf } from "../lib/content";
import { useChaptersDnd } from "../model/useChaptersDnd";
import { ChapterCard } from "./ChapterCard";
import { ChapterCardSkeleton } from "./ChapterCardSkeleton";
import { SectionCard } from "./SectionCard";
import { SortableGhost, SortableItem } from "./SortableItem";

type ChaptersListProps = {
  isLoading: boolean;
  bookId: string;
  isBookOwner?: boolean;
  isChapterOccupied?: (chapterId: string) => boolean;
  getChapterUsers?: (chapterId: string) => PresenceUser[];
};

export function ChaptersList({
  isLoading,
  bookId,
  isBookOwner = false,
  isChapterOccupied,
  getChapterUsers,
}: ChaptersListProps) {
  const { chapters, sections } = useChaptersStore();
  const { deleteChapter } = useChapters(bookId);
  const { deleteSection } = useSections(bookId);
  const { addContent } = useModalWindowStore();
  const { activeId, contextProps } = useChaptersDnd(bookId);
  const t = useTranslations("chapters");

  const items = contentItems({ sections, chapters });
  const isEmpty = !isLoading && items.length === 0;

  const numbers = readingOrder(sections, chapters).map((c) => c.id);
  const chapterNumber = (chapterId: number) => numbers.indexOf(chapterId) + 1;

  const handleDeleteChapter = async (chapterId: string) => {
    await deleteChapter(chapterId);
  };

  const handleEditSection = (sectionId: string) => {
    const section = sections.find((s) => String(s.id) === sectionId);
    if (section) addContent(<EditSectionModal sectionId={sectionId} currentTitle={section.title} />);
  };

  const handleDeleteSection = async (sectionId: string) => {
    const section = sections.find((s) => String(s.id) === sectionId);
    if (!section || !(await confirmDelete(t("deleteSectionConfirm", { title: section.title })))) return;
    await deleteSection(sectionId);
  };

  const activeChapter = activeId && allChapters({ sections, chapters }).find((c) => c.id === chapterIdOf(activeId));
  const activeSection = activeId && sections.find((s) => s.id === sectionIdOf(activeId));

  return (
    <section className="mt-10 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold tracking-tight">{t("title")}</h2>
        {isBookOwner && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => addContent(<CreateSectionModal />)} className={buttonClass("ghost")}>
              <PiFolderPlus className="size-5" />
              {t("addSection")}
            </button>
            <button type="button" onClick={() => addContent(<CreateChapterModal />)} className={buttonClass(isEmpty ? "primary" : "secondary")}>
              <PiPlus className="size-5" />
              {t("add")}
            </button>
          </div>
        )}
      </div>

      {isEmpty && (
        <EmptyState
          title={isBookOwner ? t("emptyAuthor") : t("emptyReader")}
          tiles={
            <>
              <OpenBook x={0} y={0} />
              <Mountains x={1} y={0} />
              <QoshqarMuiz x={2} y={0} />
            </>
          }
        />
      )}

      {isLoading ? (
        <div className="space-y-3">
          <ChapterCardSkeleton />
          <ChapterCardSkeleton />
          <ChapterCardSkeleton />
        </div>
      ) : (
        <DndContext {...contextProps}>
          <SortableContext items={items.map((item) => item.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-3">
              {items.map((item) => {
                if (item.type === "ghost") return <SortableGhost key={item.id} id={item.id} />;
                return (
                  <SortableItem key={item.id} id={item.id} disabled={!isBookOwner}>
                    {(dragHandleProps) =>
                      item.type === "section" ? (
                        <SectionCard
                          section={item.data}
                          bookId={bookId}
                          isBookOwner={isBookOwner}
                          onDeleteChapter={isBookOwner ? handleDeleteChapter : undefined}
                          onAddChapter={(sectionId) => addContent(<CreateChapterModal defaultSectionId={sectionId} />)}
                          onEditSection={handleEditSection}
                          onDeleteSection={handleDeleteSection}
                          isChapterOccupied={isChapterOccupied}
                          getChapterUsers={getChapterUsers}
                          chapterNumber={chapterNumber}
                          dragHandleProps={dragHandleProps}
                        />
                      ) : (
                        <ChapterCard
                          chapterId={String(item.data.id)}
                          title={item.data.title}
                          number={chapterNumber(item.data.id)}
                          bookid={bookId}
                          onDelete={isBookOwner ? handleDeleteChapter : undefined}
                          isOccupied={isChapterOccupied?.(String(item.data.id)) ?? false}
                          occupiedBy={getChapterUsers?.(String(item.data.id)) ?? []}
                          canEdit={isBookOwner}
                          dragHandleProps={dragHandleProps}
                        />
                      )
                    }
                  </SortableItem>
                );
              })}
            </div>
          </SortableContext>

          <DragOverlay
            adjustScale={false}
            dropAnimation={{ duration: 300, easing: "cubic-bezier(0.18, 0.67, 0.6, 1.22)" }}
          >
            {activeSection && (
              <div className="rounded-2xl shadow-float">
                <SectionCard section={activeSection} bookId={bookId} isBookOwner={false} />
              </div>
            )}
            {activeChapter && (
              <div className="rounded-2xl shadow-float">
                <ChapterCard
                  chapterId={String(activeChapter.id)}
                  title={activeChapter.title}
                  bookid={bookId}
                  canEdit={false}
                />
              </div>
            )}
          </DragOverlay>
        </DndContext>
      )}
    </section>
  );
}
