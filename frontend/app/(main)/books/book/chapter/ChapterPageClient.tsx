"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragStartEvent,
  DragOverlay,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import CreateBlock from "@/app/components/chatpersPage/CreateBlock";
import LayoutsList from "@/app/components/chatpersPage/editChapter/LayoutsList";
import Layout from "@/app/components/chatpersPage/editChapter/Layout";
import BookTocSidebar from "@/app/components/bookDetailsPage.tsx/BookTocSidebar";
import { useModalWindowStore } from "@/app/store/modalWindowStore";
import { useConstructor } from "@/app/hooks/useConstructor";
import { useBlocks } from "@/app/hooks/useBlocks";
import { useChapterPresence } from "@/app/hooks/useChapterPresence";
import { useAuth } from "@/app/hooks/useAuth";
import { isAuthor } from "@/app/libs/roles";
import { useChaptersStore } from "@/app/store/chaptersStore";
import { handleGetBook } from "@/app/services/book/booksApi";
import { Block } from "@/app/types/block";
import { useBlocksStore } from "@/app/store/blocksStore";
import ChapterEnd from "@/app/components/chatpersPage/ChapterEnd";
import { EmptyState } from "@/app/components/ui/bits";
import { SoftBackdrop } from "@/app/components/mosaic/SoftScene";
import { buttonClass } from "@/app/components/ui/button";
import { readingOrder } from "@/app/libs/chapterOrder";
import { useTocStore } from "@/app/store/tocStore";
import { Mountains, OpenBook, Shanyrak } from "@/app/components/mosaic/tiles";
import ChapterContentSkeleton from "./ChapterContentSkeleton";

const DESK = "min-h-[calc(100dvh-64px)] max-sm:bg-white sm:px-7 sm:pb-10 sm:pt-6 print:bg-white print:p-0";
const SHEET = "book-page mx-auto flex min-h-[calc(100dvh-136px)] max-w-[1200px] bg-white print:block print:min-h-0";
const PAGE = "min-w-0 flex-1 px-5 py-8 sm:px-12 sm:py-12 print:p-0";

export function ChapterPageSkeleton() {
  return (
    <div className={DESK}>
      <SoftBackdrop />
      <div className={SHEET}>
        <div className={PAGE}>
          <ChapterContentSkeleton />
        </div>
      </div>
    </div>
  );
}

const emptyTiles = (
  <>
    <Shanyrak x={0} y={0} />
    <OpenBook x={1} y={0} />
    <Mountains x={2} y={0} />
  </>
);

// Sortable block wrapper component
function SortableBlock({ block, isEditMode }: { block: Block; isEditMode: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: block.id,
    disabled: !isEditMode,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
    zIndex: isDragging ? 1000 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group flex w-full cursor-default bg-white ${isDragging ? "rounded-2xl shadow-float ring-2 ring-blue-700" : ""}`}
    >
      <Layout block={block} dragHandleProps={isEditMode ? { ...attributes, ...listeners } : undefined} />
    </div>
  );
}

// Drag overlay component - follows cursor during drag
function DragOverlayContent({ block }: { block: Block }) {
  return (
    <div className="flex w-full rounded-2xl bg-white opacity-90 shadow-float ring-2 ring-blue-700">
      <Layout block={block} />
    </div>
  );
}

export default function ChapterPageClient() {
  const searchParams = useSearchParams();
  const bookId = searchParams.get("book");
  const chapterId = searchParams.get("chapter");
  const isEditMode = searchParams.get("edit") === "1";

  const { addContent, removeContent } = useModalWindowStore();
  const { blocks, isLoading } = useConstructor({ bookId, chapterId });
  const { create: createBlock, swap: swapBlocks } = useBlocks();
  const { user } = useAuth();
  const { joinChapter, leaveChapter } = useChapterPresence(user);
  const { sections, chapters, setSections, setChapters } = useChaptersStore();

  const isTocOpen = useTocStore((s) => s.isOpen);
  const nextChapter = useBlocksStore((s) => s.nextChapter);
  const t = useTranslations("chapterEnd");
  const [activeId, setActiveId] = useState<number | null>(null);

  // Загружаем оглавление книги для сайдбара (разделы и главы)
  useEffect(() => {
    if (!bookId) return;
    let cancelled = false;
    handleGetBook(Number(bookId))
      .then((res) => {
        if (!cancelled && res?.data) {
          setSections(res.data.sections ?? []);
          setChapters(res.data.chapters ?? []);
        }
      })
      .catch((err) => console.error("Error fetching book toc:", err));
    return () => {
      cancelled = true;
    };
  }, [bookId, setSections, setChapters]);

  // Configure sensors for drag detection
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // 8px movement before drag starts
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  // Отправляем join при входе в главу, leave при выходе (только для авторов)
  useEffect(() => {
    if (bookId && chapterId && user && isAuthor(user)) {
      joinChapter(bookId, chapterId);
    }

    return () => {
      if (bookId && chapterId && user && isAuthor(user)) {
        leaveChapter(bookId, chapterId);
      }
    };
  }, [bookId, chapterId, user, joinChapter, leaveChapter]);

  const handleCreate = () => {
    addContent(
      <LayoutsList
        onSelect={(layoutCode) => {
          createBlock(layoutCode);
          removeContent();
        }}
      />,
    );
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as number);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);

    if (over && active.id !== over.id) {
      swapBlocks(active.id as number, over.id as number);
    }
  };

  const handleDragCancel = () => {
    setActiveId(null);
  };

  if (!bookId || !chapterId) {
    return (
      <main>
        <EmptyState title={t("noId")} tiles={emptyTiles}>
          <Link href="/books" className={buttonClass("secondary")}>
            {t("toBook")}
          </Link>
        </EmptyState>
      </main>
    );
  }

  const activeBlock = activeId ? blocks.find((b) => b.id === activeId) : null;
  const inOrder = readingOrder(sections, chapters);
  const number = inOrder.findIndex((c) => String(c.id) === chapterId) + 1;
  const section = sections.find((s) => s.chapters.some((c) => String(c.id) === chapterId));
  const chapter = [...chapters, ...sections.flatMap((s) => s.chapters)].find((c) => String(c.id) === chapterId);

  return (
    <div className={DESK}>
      <SoftBackdrop />
      <div className={SHEET}>
        <BookTocSidebar
          bookId={bookId}
          sections={sections}
          standaloneChapters={chapters}
          currentChapterId={chapterId}
          canEdit={isEditMode}
        />

        <main className={`${PAGE} ${isTocOpen ? "book-fold" : ""}`}>
          {isLoading ? (
            <ChapterContentSkeleton />
          ) : (
            <div className={`mx-auto w-full ${isEditMode ? "max-w-[860px]" : "max-w-[720px]"}`}>
              {chapter && (
                <header className="mb-8">
                  <p className="text-[15px] text-slate-600">
                    {number > 0 && t("page", { n: number, total: inOrder.length })}
                    {section && <span>, {section.title}</span>}
                  </p>
                  <h1 className="mt-1.5 text-balance text-[30px] font-bold leading-[1.15] tracking-[-0.02em] sm:text-[40px]">
                    {chapter.title}
                  </h1>
                </header>
              )}

              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onDragCancel={handleDragCancel}
              >
                <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
                  <div className={isEditMode ? "space-y-3" : "space-y-6"}>
                    {blocks.map((block) => (
                      <SortableBlock key={block.id} block={block} isEditMode={isEditMode} />
                    ))}
                  </div>
                </SortableContext>

                {/* Drag overlay - the element that follows cursor */}
                <DragOverlay
                  adjustScale={false}
                  dropAnimation={{
                    duration: 300,
                    easing: "cubic-bezier(0.16, 1, 0.3, 1)",
                  }}
                >
                  {activeBlock ? <DragOverlayContent block={activeBlock} /> : null}
                </DragOverlay>
              </DndContext>

              {isEditMode ? (
                <CreateBlock onClick={handleCreate} />
              ) : (
                <>
                  {blocks.length === 0 && <EmptyState title={t("empty")} tiles={emptyTiles} />}
                  <ChapterEnd bookId={bookId} next={nextChapter} />
                </>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
