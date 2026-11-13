"use client";

import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  PiArrowLeft,
  PiBookOpenText,
  PiCheck,
  PiClockCounterClockwise,
  PiDownloadSimple,
  PiPaperPlaneTilt,
  PiPencilSimple,
  PiTrash,
  PiX,
} from "react-icons/pi";
import Book3D from "@/app/components/mosaic/Book3D";
import { StatusBadge } from "@/app/components/ui/bits";
import { buttonClass } from "@/app/components/ui/button";
import { Dialog } from "@/app/components/ui/Dialog";
import { TextareaField } from "@/app/components/ui/fields";
import { useAuth } from "@/app/hooks/useAuth";
import { showError } from "@/app/libs/dialogs";
import { canEditBook, isBookOwner } from "@/app/libs/permissions";
import { isModerator } from "@/app/libs/roles";
import { subjectName } from "@/app/libs/subject";
import { handleUpdateBookStatus, UpdateBookStatusPayload } from "@/app/services/book/booksApi";
import { Book, BookStatus } from "@/app/types/book";
import CollaboratorsSection from "./CollaboratorsSection";

const LANGUAGE_MAP: Record<string, string> = {
  kk: "Қазақ тілі",
  ru: "Русский",
  en: "English",
};

type BookInfoCardProps = {
  book: Book;
  /** Глава, с которой начинается чтение */
  firstChapterId?: number;
  onDelete?: () => void;
  /** Список глав */
  children?: ReactNode;
};

export default function BookInfoCard({ book, firstChapterId, onDelete, children }: BookInfoCardProps) {
  const { user } = useAuth();
  const locale = useLocale();
  const rejectFormId = useId();
  const [currentStatus, setCurrentStatus] = useState<BookStatus>(book.status ?? "draft");
  const [isUpdating, setIsUpdating] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const t = useTranslations("book");
  const tFilters = useTranslations("filters");
  const tCommon = useTranslations("common");

  const { id, title, subject, grade } = book;
  const canModerate = isModerator(user);
  const canEdit = canEditBook(
    user,
    book.created_by,
    book.collaborators?.map((c) => c.id),
  );
  const isOwner = isBookOwner(user, book.created_by);

  const handleStatusChange = async (newStatus: BookStatus, reason?: string) => {
    if (newStatus === currentStatus || isUpdating) return;

    const payload: UpdateBookStatusPayload = { status: newStatus };
    if (reason) payload.reason = reason;

    setIsUpdating(true);
    const result = await handleUpdateBookStatus(id, payload);
    setIsUpdating(false);

    if (result.success) {
      setCurrentStatus(newStatus);
      closeReject();
    } else {
      showError(result.message || t("statusError"));
    }
  };

  const closeReject = () => {
    setShowRejectModal(false);
    setRejectReason("");
  };

  const facts = [
    grade && tFilters("gradeN", { n: grade.level }),
    subject && subjectName(subject, locale),
    book.language && (LANGUAGE_MAP[book.language] ?? book.language),
  ].filter(Boolean);

  const canSend = currentStatus === "draft" && canEdit;
  const canReview = currentStatus === "pending" && canModerate;
  // Синяя кнопка одна: сначала то, чего книга ждёт от этого человека, иначе чтение
  const readVariant = canSend || canReview ? "secondary" : "primary";

  return (
    <section>
      <Link href="/books" className={buttonClass("ghost", "sm", "-ml-3.5 mb-5")}>
        <PiArrowLeft className="size-4.5" />
        {tFilters("allBooks")}
      </Link>

      <div className="book-page grid gap-x-12 gap-y-8 bg-white sm:p-8 md:grid-cols-[220px_1fr] md:grid-rows-[auto_1fr] lg:p-12">
        <div className="group w-36 md:w-full">
          <Book3D title={title} coverUrl={book.cover_image_url} subject={subject?.alias} />
        </div>

        <div className="min-w-0 md:row-span-2">
          <div className="flex flex-col items-start">
            {(canEdit || currentStatus !== "published") && <StatusBadge status={currentStatus} />}
            <h1 className="mt-3 first:mt-0 text-balance text-[28px] font-bold leading-[1.15] tracking-[-0.02em] sm:text-4xl">
              {title}
            </h1>
            <p className="mt-3 text-base text-slate-600">{facts.join(", ")}</p>
            {book.settings?.author && (
              <p className="mt-1 text-base text-slate-600">{t("createdBy", { name: book.settings.author })}</p>
            )}
            {book.description && (
              <p className="mt-4 max-w-[65ch] whitespace-pre-line text-base leading-relaxed text-slate-700">
                {book.description}
              </p>
            )}

            {book.rejection_reason && currentStatus === "draft" && (
              <div className="mt-5 w-full max-w-2xl rounded-[10px] bg-red-50 px-4 py-3">
                <p className="text-sm font-semibold text-red-800">{t("rejectionReasonLabel")}</p>
                <p className="mt-1 whitespace-pre-line text-[15px] leading-relaxed text-red-800">
                  {book.rejection_reason}
                </p>
              </div>
            )}

            <div className="mt-6 flex w-full flex-wrap gap-2.5">
              {canSend && (
                <button
                  type="button"
                  onClick={() => handleStatusChange("pending")}
                  disabled={isUpdating}
                  className={buttonClass(firstChapterId === undefined ? "secondary" : "primary")}
                >
                  <PiPaperPlaneTilt className="size-5" />
                  {t("toModeration")}
                </button>
              )}
              {canReview && (
                <>
                  <button
                    type="button"
                    onClick={() => handleStatusChange("published")}
                    disabled={isUpdating}
                    className={buttonClass()}
                  >
                    <PiCheck className="size-5" />
                    {t("approve")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRejectModal(true)}
                    disabled={isUpdating}
                    className={buttonClass("secondary")}
                  >
                    <PiX className="size-5" />
                    {t("reject")}
                  </button>
                </>
              )}
              {firstChapterId !== undefined && (
                <Link
                  href={`/books/book/chapter?chapter=${firstChapterId}&book=${id}`}
                  className={buttonClass(readVariant)}
                >
                  <PiBookOpenText className="size-5" />
                  {t("read")}
                </Link>
              )}
              {canEdit && (
                <Link href={`/books/book/edit?book=${id}`} className={buttonClass("secondary")}>
                  <PiPencilSimple className="size-5" />
                  {t("edit")}
                </Link>
              )}
            </div>
          </div>
          {children}
        </div>

        <aside>
          <div className="-ml-3.5 flex flex-wrap md:flex-col md:items-start">
            <Link href={`/books/book/print?book=${id}`} className={buttonClass("ghost", "sm")}>
              <PiDownloadSimple className="size-4.5" />
              {t("downloadPdf")}
            </Link>
            {canEdit && (
              <Link href={`/books/book/history?book=${id}`} className={buttonClass("ghost", "sm")}>
                <PiClockCounterClockwise className="size-4.5" />
                {t("history")}
              </Link>
            )}
            {isOwner && onDelete && (
              <button type="button" onClick={onDelete} className={buttonClass("dangerGhost", "sm")}>
                <PiTrash className="size-4.5" />
                {t("delete")}
              </button>
            )}
          </div>

          {isOwner && (
            <div className="mt-4 border-t border-slate-200 pt-4">
              <CollaboratorsSection bookId={id} isOwner={isOwner} />
            </div>
          )}
        </aside>
      </div>

      {showRejectModal && (
        <Dialog
          onClose={closeReject}
          title={t("rejectTitle")}
          subtitle={t("rejectDescription")}
          footer={
            <>
              <button type="button" onClick={closeReject} className={buttonClass("secondary")}>
                {tCommon("cancel")}
              </button>
              <button
                type="submit"
                form={rejectFormId}
                disabled={!rejectReason.trim() || isUpdating}
                className={buttonClass("danger")}
              >
                {isUpdating ? tCommon("loading") : t("reject")}
              </button>
            </>
          }
        >
          <form
            id={rejectFormId}
            onSubmit={(e) => {
              e.preventDefault();
              if (rejectReason.trim()) handleStatusChange("draft", rejectReason.trim());
            }}
          >
            <TextareaField
              label={t("rejectReason")}
              rows={4}
              autoFocus
              spellCheck
              placeholder={t("rejectReasonPlaceholder")}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
          </form>
        </Dialog>
      )}
    </section>
  );
}
