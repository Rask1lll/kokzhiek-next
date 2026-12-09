"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { ChaptersList } from "@/widgets/chapters-list";
import { useChapterPresence } from "@/features/chapter-presence";
import { type Book, deleteBook, getBook } from "@/entities/book";
import { readingOrder, useChaptersStore } from "@/entities/chapter";
import { canEditBook, isAuthor, useAuth } from "@/entities/user";
import { confirmDelete } from "@/shared/lib/dialogs";
import { useSearchParams } from "@/shared/lib/navigation";
import { buttonClass } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { Mountains, SoftBackdrop, Tumar, Yurt } from "@/shared/ui/mosaic";
import { BookInfoCard } from "./BookInfoCard";
import { BookInfoCardSkeleton } from "./BookInfoCardSkeleton";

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

export function BookPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const t = useTranslations("book");
  const id = searchParams.get("book");
  const [book, setBook] = useState<Book | null>(null);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const isLoading = id !== null && loadedId !== id;
  const { chapters, sections, setChapters, setSections } = useChaptersStore();
  const { user } = useAuth();
  const { isConnected, requestBookPresence, isChapterOccupied, getChapterUsers } = useChapterPresence(user);

  const onDeleteBook = async () => {
    if (!book) return;

    if (!(await confirmDelete(t("deleteConfirm", { title: book.title })))) return;

    router.push("/books");
    await deleteBook(book.id);
  };

  useEffect(() => {
    if (!id) return;
    getBook(Number(id)).then((result) => {
      if (result.success) {
        setSections(result.data.sections ?? []);
        setChapters(result.data.chapters ?? []);
        setBook(result.data);
      }
      setLoadedId(id);
    });
  }, [id, setChapters, setSections]);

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
            <ChaptersList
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
