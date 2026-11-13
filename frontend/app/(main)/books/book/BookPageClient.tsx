"use client";

import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import BookInfoCard from "@/app/components/bookDetailsPage.tsx/BookInfoCard";
import BookInfoCardSkeleton from "@/app/components/bookDetailsPage.tsx/BookInfoCardSkeleton";
import ChaptersContainer from "@/app/components/bookDetailsPage.tsx/ChaptersContainer";
import { readingOrder } from "@/app/libs/chapterOrder";
import { Mountains, Tumar, Yurt } from "@/app/components/mosaic/tiles";
import { EmptyState } from "@/app/components/ui/bits";
import { SoftBackdrop } from "@/app/components/mosaic/SoftScene";
import { buttonClass } from "@/app/components/ui/button";
import { confirmDelete } from "@/app/libs/dialogs";
import { useEffect, useState } from "react";
import { useChaptersStore } from "@/app/store/chaptersStore";
import { Book } from "@/app/types/book";
import { handleDeleteBook, handleGetBook } from "@/app/services/book/booksApi";
import { useChapterPresence } from "@/app/hooks/useChapterPresence";
import { useAuth } from "@/app/hooks/useAuth";
import { isAuthor } from "@/app/libs/roles";
import { canEditBook } from "@/app/libs/permissions";

const DESK = "min-h-[calc(100dvh-64px)] max-sm:bg-white";
const PAGE = "mx-auto max-w-[1160px] px-5 py-6 sm:px-10 sm:pb-12";

export function BookPageSkeleton() {
  return (
    <main className={DESK}>
      <SoftBackdrop />
      <div className={PAGE}>
        <BookInfoCardSkeleton />
      </div>
    </main>
  );
}

export default function BookPageClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const t = useTranslations("book");
  const id = searchParams.get("book");
  const [book, setBook] = useState<Book | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { chapters, sections, setChapters, setSections } = useChaptersStore();
  const { user } = useAuth();
  const { isConnected, requestBookPresence, isChapterOccupied, getChapterUsers } = useChapterPresence(user);

  const onDeleteBook = async () => {
    if (!book) return;

    if (!(await confirmDelete(t("deleteConfirm", { title: book.title })))) return;

    router.push("/books");
    await handleDeleteBook(book.id);
  };

  useEffect(() => {
    if (!id) {
      setIsLoading(false);
      return;
    }

    async function fetchBook() {
      if (!id) return;
      setIsLoading(true);
      try {
        const res = await handleGetBook(Number(id));
        if (res?.data) {
          setSections(res.data.sections ?? []);
          setChapters(res.data.chapters ?? []);
          setBook(res.data);
        }
      } catch (error) {
        console.error("Error fetching book:", error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchBook();
  }, [id, setChapters]);

  // Запрашиваем состояние глав когда WebSocket подключен
  useEffect(() => {
    if (id && isConnected) {
      requestBookPresence(id);
    }
  }, [id, isConnected, requestBookPresence]);

  // Первая глава по тому же порядку, что и в списке: разделы и отдельные главы вперемешку
  const firstChapterId = readingOrder(sections, chapters)[0]?.id;

  if (!isLoading && !book) {
    return (
      <main className={PAGE}>
        <EmptyState
          title={t("notFound")}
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
      </main>
    );
  }

  return (
    <main className={DESK}>
      <SoftBackdrop />
      <div className={PAGE}>
        {isLoading || !book ? (
          <BookInfoCardSkeleton />
        ) : (
          <BookInfoCard key={book.id} book={book} firstChapterId={firstChapterId} onDelete={onDeleteBook}>
            <ChaptersContainer
              bookId={id as string}
              isLoading={isLoading}
              isBookOwner={canEditBook(user, book.created_by, book.collaborators?.map((c) => c.id))}
              isChapterOccupied={isAuthor(user) ? isChapterOccupied : undefined}
              getChapterUsers={isAuthor(user) ? getChapterUsers : undefined}
            />
          </BookInfoCard>
        )}
      </div>
    </main>
  );
}
