"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { PiCopy, PiTrash } from "react-icons/pi";
import Book3D from "@/app/components/mosaic/Book3D";
import BookCover from "@/app/components/mosaic/BookCover";
import { StatusBadge } from "@/app/components/ui/bits";
import { buttonClass } from "@/app/components/ui/button";
import { subjectName } from "@/app/libs/subject";
import { Book } from "@/app/types/book";
import { ViewMode } from "../filters/BooksViewModeToggle";

type BookCardProps = {
  book: Book;
  canEdit?: boolean;
  onDelete: (bookId: number, bookTitle: string) => void;
  onDuplicate?: (bookId: number, bookTitle: string) => void;
  viewMode?: ViewMode;
};

export default function BookCard({ book, canEdit = false, onDelete, onDuplicate, viewMode = "grid" }: BookCardProps) {
  const t = useTranslations("book");
  const tFilters = useTranslations("filters");
  const locale = useLocale();
  const { id, title, status = "draft", subject, grade } = book;

  // Читателю показывают только опубликованные книги, отметка на каждой ему ничего не говорит
  const showStatus = canEdit || status !== "published";

  const meta = [grade && tFilters("gradeN", { n: grade.level }), subject && subjectName(subject, locale)]
    .filter(Boolean)
    .join(", ");

  const cover = (className: string) => (
    <BookCover title={title} coverUrl={book.cover_image_url} subject={subject?.alias} className={className} />
  );

  // Ссылка растянута на всю карточку, кнопки лежат поверх неё
  const link = (
    <Link href={`/books/book?book=${id}`} className="rounded-sm after:absolute after:inset-0 after:rounded-2xl">
      {title}
    </Link>
  );

  const actions = canEdit && (
    <div className="relative z-10 -mr-2 flex">
      <button
        type="button"
        onClick={() => onDuplicate?.(id, title)}
        title={t("duplicate")}
        aria-label={`${t("duplicate")}: ${title}`}
        className={buttonClass("ghost", "icon", "!text-slate-500 hover:!text-slate-900")}
      >
        <PiCopy />
      </button>
      <button
        type="button"
        onClick={() => onDelete(id, title)}
        title={t("delete")}
        aria-label={`${t("delete")}: ${title}`}
        className={buttonClass("dangerGhost", "icon")}
      >
        <PiTrash />
      </button>
    </div>
  );

  if (viewMode === "list") {
    return (
      <article className="group relative flex items-center gap-5 py-4 transition-colors hover:bg-slate-50">
        <div className="w-14 shrink-0">{cover("")}</div>
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 text-base font-semibold leading-snug group-hover:text-blue-700">{link}</h3>
          {meta && <p className="mt-1 text-sm text-slate-600">{meta}</p>}
        </div>
        {showStatus && <StatusBadge status={status} />}
        {actions}
      </article>
    );
  }

  return (
    <article className="group relative flex flex-col">
      <div className="px-[12%] sm:px-8">
        <Book3D title={title} coverUrl={book.cover_image_url} subject={subject?.alias} />
      </div>
      <div className="shelf" aria-hidden="true" />
      <div className="flex flex-1 flex-col px-2 sm:px-5">
      <h3 className="mt-4 line-clamp-2 text-base font-semibold leading-snug group-hover:text-blue-700">{link}</h3>
      {meta && <p className="mt-1 text-sm leading-snug text-slate-600">{meta}</p>}
      {(showStatus || canEdit) && (
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 pt-2">
          <span className="flex h-9 items-center">{showStatus && <StatusBadge status={status} />}</span>
          {actions}
        </div>
      )}
      </div>
    </article>
  );
}
