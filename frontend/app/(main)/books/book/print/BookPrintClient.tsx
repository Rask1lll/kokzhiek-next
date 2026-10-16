"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { handleGetBook } from "@/app/services/book/booksApi";
import { getChapterState } from "@/app/services/constructor/constructorApi";
import { Book } from "@/app/types/book";
import { Chapter } from "@/app/types/chapter";
import { Block } from "@/app/types/block";
import Layout from "@/app/components/chatpersPage/editChapter/Layout";
import { PiArrowLeft, PiDownloadSimple } from "react-icons/pi";
import Loading from "@/app/components/Loading/Loading";
import { Mountains, Tumar, Yurt } from "@/app/components/mosaic/tiles";
import { EmptyState } from "@/app/components/ui/bits";
import { buttonClass } from "@/app/components/ui/button";

type ChapterWithBlocks = {
  chapter: Chapter;
  blocks: Block[];
};

export default function BookPrintClient() {
  const searchParams = useSearchParams();
  const bookId = searchParams.get("book");
  const t = useTranslations("book");

  const [book, setBook] = useState<Book | null>(null);
  const [chaptersData, setChaptersData] = useState<ChapterWithBlocks[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!bookId) return;

    async function fetchBookAndChapters() {
      setIsLoading(true);
      setError(null);

      try {
        const bookRes = await handleGetBook(Number(bookId));

        if (!bookRes?.data) {
          setError(t("notFound"));
          return;
        }

        const bookData: Book = bookRes.data;
        setBook(bookData);

        // Порядок как на странице книги: разделы со своими главами и отдельные главы вперемешку
        const sortedChapters: Chapter[] = [
          ...(bookData.sections ?? []).map((s) => ({
            order: s.order,
            chapters: [...s.chapters].sort((a, b) => a.order - b.order),
          })),
          ...(bookData.chapters ?? []).map((c) => ({ order: c.order, chapters: [c] })),
        ]
          .sort((a, b) => a.order - b.order)
          .flatMap((item) => item.chapters);

        const chaptersWithBlocks: ChapterWithBlocks[] = [];

        for (const chapter of sortedChapters) {
          if (!bookId) return;
          try {
            const chapterState = await getChapterState(
              bookId,
              String(chapter.id)
            );
            if (chapterState.success) {
              chaptersWithBlocks.push({
                chapter,
                blocks: chapterState.data.blocks,
              });
            }
          } catch (err) {
            console.error(`Error fetching chapter ${chapter.id}:`, err);
            chaptersWithBlocks.push({
              chapter,
              blocks: [],
            });
          }
        }

        setChaptersData(chaptersWithBlocks);
      } catch (err) {
        console.error("Error fetching book:", err);
        setError(t("loadError"));
      } finally {
        setIsLoading(false);
      }
    }

    fetchBookAndChapters();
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
                    <Layout block={block} />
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
