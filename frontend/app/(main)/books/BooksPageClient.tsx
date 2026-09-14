"use client";

import { useCallback, useEffect, useState } from "react";
import BookCard from "@/app/components/booksPage/booksSection/booksList/BookCard";
import BookCardSkeleton from "@/app/components/booksPage/booksSection/booksList/BookCardSkeleton";
import BooksFilterBar, {
  BooksFilterState,
} from "@/app/components/booksPage/booksSection/filters/BooksFilterBar";
import { ViewMode } from "@/app/components/booksPage/booksSection/filters/BooksViewModeToggle";
import { useBooksStore } from "@/app/store/booksStore";
import { useBooks } from "@/app/hooks/useBooks";
import { useAuth } from "@/app/hooks/useAuth";
import { GetBooksParams } from "@/app/services/book/booksApi";
import { BookStatus } from "@/app/types/book";
import CreateBookSection, { CreateBookButton } from "@/app/components/booksPage/bookCreating/CreateBookSection";
import { Mountains, Shanyrak, Shelf } from "@/app/components/mosaic/tiles";
import { EmptyState } from "@/app/components/ui/bits";
import { buttonClass } from "@/app/components/ui/button";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { showError } from "@/app/libs/dialogs";
import { isAuthor, isStudent } from "@/app/libs/roles";

const DEFAULT_FILTERS: GetBooksParams = { sort_by: "recent", sort_order: "desc" };

export default function BooksPageClient() {
  const { books } = useBooksStore();
  const { deleteBook, duplicateBook, getBooks, isLoading } = useBooks();
  const { user } = useAuth();
  const router = useRouter();
  const t = useTranslations("books");
  const tBook = useTranslations("book");
  const canEdit = isAuthor(user);
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [filters, setFilters] = useState<GetBooksParams>(DEFAULT_FILTERS);
  const [filterKey, setFilterKey] = useState(0);

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setViewMode("grid");
    setFilterKey((key) => key + 1);
  };

  const fetchBooks = useCallback(() => {
    getBooks(filters);
  }, [getBooks, filters]);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  const handleFilterChange = (state: BooksFilterState) => {
    setViewMode(state.viewMode);

    const newFilters: GetBooksParams = {
      sort_by: state.sortBy,
      sort_order: state.sortOrder,
    };

    if (state.search) {
      newFilters.search = state.search;
    }
    if (state.status !== "all") {
      newFilters.status = state.status as BookStatus;
    }
    if (state.gradeId) {
      newFilters.grade_id = state.gradeId;
    }
    if (state.subjectId) {
      newFilters.subject_id = state.subjectId;
    }

    setFilters(newFilters);
  };

  const handleDuplicateBook = async (bookId: number) => {
    const result = await duplicateBook(bookId);
    if (result.success) {
      await getBooks(filters);
      router.push(`/books/book?book=${result.data.id}`);
    } else {
      showError(result.message || tBook("duplicateError"));
    }
  };

  const isFiltered = Boolean(filters.search || filters.status || filters.grade_id || filters.subject_id);

  return (
    <main className="mx-auto min-h-[calc(100dvh-64px)] max-w-[1280px] space-y-6 px-5 py-6 sm:px-8 sm:py-8">
      <CreateBookSection />
      <BooksFilterBar
        key={filterKey}
        onChange={handleFilterChange}
        hideStatuses={isStudent(user) ? ["draft", "pending"] : undefined}
      />
      {!isLoading && books.length === 0 ? (
        <EmptyState
          title={isFiltered ? t("emptyFilter") : canEdit ? t("emptyAuthor") : t("emptyReader")}
          tiles={
            <>
              <Shelf x={0} y={0} />
              {isFiltered ? <Mountains x={2} y={0} /> : <Shanyrak x={2} y={0} />}
            </>
          }
        >
          {isFiltered ? (
            <button type="button" onClick={resetFilters} className={buttonClass("secondary")}>
              {t("resetFilters")}
            </button>
          ) : (
            canEdit && <CreateBookButton />
          )}
        </EmptyState>
      ) : (
        <div
          className={
            viewMode === "list"
              ? "divide-y divide-slate-200 border-y border-slate-200"
              : "grid grid-cols-2 gap-y-9 pt-3 overflow-x-clip sm:grid-cols-[repeat(auto-fill,minmax(230px,1fr))] sm:gap-y-12"
          }
        >
          {isLoading && books.length === 0
            ? [0, 1, 2, 3, 4].map((i) => <BookCardSkeleton key={i} viewMode={viewMode} />)
            : books.map((el) => (
                <BookCard
                  key={el.id}
                  book={el}
                  canEdit={canEdit}
                  onDelete={deleteBook}
                  onDuplicate={handleDuplicateBook}
                  viewMode={viewMode}
                />
              ))}
        </div>
      )}
    </main>
  );
}
