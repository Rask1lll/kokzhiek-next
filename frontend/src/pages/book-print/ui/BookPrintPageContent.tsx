"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { PiArrowLeft, PiDownloadSimple } from "react-icons/pi";
import { BlockLayout } from "@/widgets/chapter-content";
import { type Block, getChapterState } from "@/entities/block";
import { type Book, getBook } from "@/entities/book";
import { type Chapter, readingOrder } from "@/entities/chapter";
import { useSearchParams } from "@/shared/lib/navigation";
import { buttonClass } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { Loading } from "@/shared/ui/loading";
import { Mountains, Tumar, Yurt } from "@/shared/ui/mosaic";

type ChapterWithBlocks = {
  chapter: Chapter;
  blocks: Block[];
};

export function BookPrintPageContent() {
  const searchParams = useSearchParams();
  const bookId = searchParams.get("book");
  const t = useTranslations("book");

  const [book, setBook] = useState<Book | null>(null);
  const [chaptersData, setChaptersData] = useState<ChapterWithBlocks[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!bookId) return;

    async function load(id: string) {
      setIsLoading(true);
      setError(null);

      const result = await getBook(Number(id));
      if (!result.success) {
        setError(t(result.status === 0 ? "loadError" : "notFound"));
        setIsLoading(false);
        return;
      }
      setBook(result.data);

      const loaded: ChapterWithBlocks[] = [];
      for (const chapter of readingOrder(result.data.sections ?? [], result.data.chapters ?? [])) {
        const state = await getChapterState(id, String(chapter.id));
        if (state.success) loaded.push({ chapter, blocks: state.data.blocks });
      }
      setChaptersData(loaded);
      setIsLoading(false);
    }

    load(bookId);
  }, [bookId, t]);

  const handlePrint = () => {
    window.print();
  };

  if (!bookId || error) {
    return (
      <EmptyState
        title={error ?? t("noBookId")}
        tiles={
          <>
            <Mountains x={0} y={0} />
            <Yurt x={1} y={0} />
            <Tumar x={2} y={0} />
          </>
        }
      >
        <Link href="/books" className={buttonClass("secondary")}>
          {t("back")}
        </Link>
      </EmptyState>
    );
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center" role="status">
        <span className="size-10 text-blue-700">
          <Loading />
        </span>
        <span className="sr-only">{t("loadingBook")}</span>
      </div>
    );
  }

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white print:hidden">
        <div className="mx-auto flex h-16 max-w-[900px] items-center justify-between px-5 sm:px-8">
          <Link href={`/books/book?book=${bookId}`} className={buttonClass("ghost", "sm", "-ml-3.5")}>
            <PiArrowLeft className="size-4.5" />
            {t("back")}
          </Link>
          <button type="button" onClick={handlePrint} className={buttonClass()}>
            <PiDownloadSimple className="size-5" />
            {t("downloadPdf")}
          </button>
        </div>
      </header>

      <main className="min-h-screen py-10 print:p-0">
        <div className="mx-auto max-w-[900px] px-5 sm:px-8 print:max-w-none print:px-0">
          <div className="mb-10 print:mb-4">
            <h1 className="text-3xl font-bold text-slate-900 print:text-2xl">
              {book?.title}
            </h1>
            {book?.settings?.author && (
              <p className="mt-2 text-slate-600">{book.settings.author}</p>
            )}
          </div>

          {chaptersData.map(({ chapter, blocks }, chapterIndex) => (
            <div
              key={chapter.id}
              className="mb-12 print:break-before-page print:first:break-before-avoid"
            >
              <h2 className="text-xl font-semibold text-slate-800 mb-4 pb-2 border-b border-slate-200">
                {chapterIndex + 1}. {chapter.title}
              </h2>

              <div className="space-y-1">
                {blocks.map((block) => (
                  <div key={block.id} className="bg-white rounded-lg p-1">
                    <BlockLayout block={block} />
                  </div>
                ))}
              </div>

              {blocks.length === 0 && (
                <p className="text-slate-500 italic py-4">{t("emptyChapter")}</p>
              )}
            </div>
          ))}

          {chaptersData.length === 0 && (
            <p className="text-slate-500 text-center py-10">{t("noChapters")}</p>
          )}
        </div>
      </main>
    </>
  );
}
