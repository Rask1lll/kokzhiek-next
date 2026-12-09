"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { CreateBlock, LayoutsList } from "@/widgets/chapter-content";
import { BookTocSidebar, useTocStore } from "@/features/book-toc";
import { useChapterPresence } from "@/features/chapter-presence";
import { useBlocks, useBlocksStore, useConstructor } from "@/entities/block";
import { getBook } from "@/entities/book";
import { readingOrder, useChaptersStore } from "@/entities/chapter";
import { isAuthor, useAuth } from "@/entities/user";
import { useModalWindowStore } from "@/shared/lib/modal";
import { useSearchParams } from "@/shared/lib/navigation";
import { buttonClass } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { Mountains, OpenBook, Shanyrak, SoftBackdrop } from "@/shared/ui/mosaic";
import { BlocksList } from "./BlocksList";
import { ChapterContentSkeleton } from "./ChapterContentSkeleton";
import { ChapterEnd } from "./ChapterEnd";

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

export function ChapterPageContent() {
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

  // Загружаем оглавление книги для сайдбара (разделы и главы)
  useEffect(() => {
    if (!bookId) return;
    let cancelled = false;
    getBook(Number(bookId)).then((result) => {
      if (cancelled || !result.success) return;
      setSections(result.data.sections ?? []);
      setChapters(result.data.chapters ?? []);
    });
    return () => {
      cancelled = true;
    };
  }, [bookId, setSections, setChapters]);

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

              <BlocksList blocks={blocks} isEditMode={isEditMode} onSwap={swapBlocks} />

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
