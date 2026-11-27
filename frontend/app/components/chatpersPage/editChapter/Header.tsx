"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useEffect } from "react";
import { useAuth } from "@/app/hooks/useAuth";
import { canEditBook } from "@/app/libs/permissions";
import { handleGetBook } from "@/app/services/book/booksApi";
import { useBlocksStore } from "@/app/store/blocksStore";
import { PiArrowLeft, PiCaretLeft, PiCaretRight, PiDownloadSimple, PiEye, PiListBullets, PiPencilSimple } from "react-icons/pi";
import { STORAGE_KEY_OPEN } from "@/app/components/bookDetailsPage.tsx/BookTocSidebar";
import { buttonClass } from "@/app/components/ui/button";
import { useTocStore } from "@/app/store/tocStore";
import type { Chapter } from "@/app/types/chapter";

export default function ChapterHeader() {
  const t = useTranslations("chapterHeader");
  const param = useSearchParams();
  const path = usePathname();
  const bookId = param.get("book");
  const chapter = param.get("chapter");
  const isEdit = param.get("edit");
  const { user } = useAuth();
  const { prevChapter, nextChapter } = useBlocksStore();
  const [bookCreatedBy, setBookCreatedBy] = useState<number | null>(null);
  const [bookTitle, setBookTitle] = useState("");
  const [collaboratorIds, setCollaboratorIds] = useState<number[]>([]);

  // Загружаем данные книги для проверки прав
  useEffect(() => {
    if (!bookId) return;

    async function fetchBookOwner() {
      try {
        const res = await handleGetBook(Number(bookId));
        if (res?.data) {
          setBookTitle(res.data.title);
          if (res.data.created_by) setBookCreatedBy(res.data.created_by);
          if (res.data.collaborators) {
            setCollaboratorIds(res.data.collaborators.map((c) => c.id));
          }
        }
      } catch (error) {
        console.error("Error fetching book owner:", error);
      }
    }

    fetchBookOwner();
  }, [bookId]);

  const canEdit = canEditBook(
    user,
    bookCreatedBy ?? undefined,
    collaboratorIds,
  );

  const { isOpen, setOpen, setDrawer } = useTocStore();

  // На широком экране кнопка прячет колонку слева, на узком открывает окно с оглавлением
  const handleToc = () => {
    if (!window.matchMedia("(min-width: 1024px)").matches) {
      setDrawer(true);
      return;
    }
    setOpen(!isOpen);
    try {
      localStorage.setItem(STORAGE_KEY_OPEN, JSON.stringify(!isOpen));
    } catch {
      // ignore
    }
  };

  const chapterLink = (target: Chapter | null, label: string, Icon: typeof PiCaretLeft) =>
    target ? (
      <Link
        href={`${path}?chapter=${target.id}&book=${bookId}${isEdit ? "&edit=1" : ""}`}
        title={`${label}: ${target.title}`}
        aria-label={`${label}: ${target.title}`}
        className={buttonClass("ghost", "icon")}
      >
        <Icon />
      </Link>
    ) : (
      <span className="grid size-9 place-items-center text-lg text-slate-300" aria-hidden="true">
        <Icon />
      </span>
    );

  const modes = [
    { href: `${path}?chapter=${chapter}&book=${bookId}&edit=1`, active: Boolean(isEdit), icon: PiPencilSimple, label: t("edit") },
    { href: `${path}?chapter=${chapter}&book=${bookId}`, active: !isEdit, icon: PiEye, label: t("view") },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white print:hidden">
      <div className="flex h-16 items-center justify-between gap-2 px-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-1">
          <Link href={`/books/book?book=${bookId}`} title={t("back")} className={buttonClass("ghost", "sm", "min-w-0 !shrink !px-2.5")}>
            <PiArrowLeft className="size-5 shrink-0" />
            <span className="hidden max-w-60 truncate sm:inline">{bookTitle || t("back")}</span>
          </Link>
          <button type="button" onClick={handleToc} title={t("toc")} aria-label={t("toc")} className={buttonClass("ghost", "sm", "!px-2.5")}>
            <PiListBullets className="size-5" />
            <span className="hidden md:inline">{t("toc")}</span>
          </button>
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          {chapterLink(prevChapter, t("prev"), PiCaretLeft)}
          {chapterLink(nextChapter, t("next"), PiCaretRight)}
          {!isEdit && (
            <button
              type="button"
              onClick={() => window.print()}
              title={t("saveAsPdf")}
              aria-label={t("saveAsPdf")}
              className={buttonClass("ghost", "sm", "!px-2.5")}
            >
              <PiDownloadSimple className="size-5" />
              <span className="hidden sm:inline">{t("pdf")}</span>
            </button>
          )}
          {canEdit && (
            <div className="flex rounded-[10px] border border-slate-300 p-1">
              {modes.map(({ href, active, icon: Icon, label }) => (
                <Link
                  key={href}
                  href={href}
                  title={label}
                  aria-label={label}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-8 items-center gap-1.5 rounded-md px-2.5 text-sm font-semibold transition-colors ${
                    active ? "bg-ice text-blue-800" : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="size-4.5" />
                  <span className="hidden md:inline">{label}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
      {!isEdit && <div className="reading-progress absolute inset-x-0 -bottom-px h-[3px] bg-blue-700" aria-hidden="true" />}
    </header>
  );
}
