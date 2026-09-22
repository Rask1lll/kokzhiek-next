"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { PiDotsSixVerticalBold, PiLock, PiPencilSimple, PiSpinnerGap, PiTrash } from "react-icons/pi";
import { Avatar } from "@/app/components/ui/bits";
import { buttonClass } from "@/app/components/ui/button";
import { PresenceUser } from "@/app/hooks/useChapterPresence";
import { confirmDelete } from "@/app/libs/dialogs";
import { useModalWindowStore } from "@/app/store/modalWindowStore";
import EditChapterModal from "./EditChapterModal";

type ChapterCardProps = {
  chapterId: string;
  title: string;
  bookid: string;
  /** Номер главы по порядку чтения */
  number?: number;
  onDelete?: (chapterId: string) => Promise<void>;
  isOccupied?: boolean;
  occupiedBy?: PresenceUser[];
  canEdit?: boolean;
  dragHandleProps?: Record<string, unknown>;
};

export default function ChapterCard({
  chapterId,
  title,
  bookid,
  number,
  onDelete,
  isOccupied = false,
  occupiedBy = [],
  canEdit = false,
  dragHandleProps,
}: ChapterCardProps) {
  const t = useTranslations("chapters");
  const { addContent } = useModalWindowStore();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!onDelete || !(await confirmDelete(t("deleteConfirm", { title })))) return;
    setIsDeleting(true);
    try {
      await onDelete(chapterId);
    } catch (err) {
      console.error("Error deleting chapter:", err);
    } finally {
      setIsDeleting(false);
    }
  };

  // Главу уже правит другой автор: войти нельзя, видно, кто там
  if (isOccupied) {
    const name = occupiedBy[0]?.name || t("someone");
    return (
      <div className="flex min-h-16 items-center gap-4 rounded-2xl border border-sun bg-sun/15 px-5 py-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-sun text-ink">
          <PiLock className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-base font-medium leading-snug">{title}</span>
          <span className="mt-0.5 block text-sm text-slate-700">{t("occupiedBy", { name })}</span>
        </span>
        <span className="flex gap-1">
          {occupiedBy.slice(0, 3).map((u) => (
            <Avatar key={u.id} id={Number(u.id) || 0} name={u.name} className="size-8" />
          ))}
        </span>
      </div>
    );
  }

  const href = `/books/book/chapter?chapter=${chapterId}&book=${bookid}${canEdit ? "&edit=1" : ""}`;

  return (
    <div
      className={`relative flex min-h-13 items-center gap-3 rounded-[10px] bg-white px-3 py-2 transition-colors hover:bg-ice ${
        isDeleting ? "pointer-events-none opacity-50" : ""
      }`}
    >
      {dragHandleProps && (
        <button
          type="button"
          {...dragHandleProps}
          aria-label={`${t("drag")}: ${title}`}
          className="relative z-10 -ml-3 -mr-2 grid h-10 w-7 shrink-0 cursor-grab touch-none place-items-center rounded-md text-slate-400 hover:text-slate-700 active:cursor-grabbing"
        >
          <PiDotsSixVerticalBold className="size-5" />
        </button>
      )}
      <Link
        href={href}
        className="min-w-0 flex-1 text-base font-medium leading-snug after:absolute after:inset-0 after:rounded-[10px]"
      >
        <span className="flex items-baseline gap-3">
          {number !== undefined && <span className="min-w-5 shrink-0 tabular-nums text-slate-500">{number}</span>}
          <span className="line-clamp-2">{title}</span>
        </span>
      </Link>
      {canEdit && (
        <span className="relative z-10 -mr-2 flex">
          <button
            type="button"
            title={t("rename")}
            aria-label={`${t("rename")}: ${title}`}
            onClick={() => addContent(<EditChapterModal chapterId={chapterId} currentTitle={title} />)}
            className={buttonClass("ghost", "icon", "!text-slate-500 hover:!text-slate-900")}
          >
            <PiPencilSimple />
          </button>
          {onDelete && (
            <button
              type="button"
              title={t("delete")}
              aria-label={`${t("delete")}: ${title}`}
              onClick={handleDelete}
              disabled={isDeleting}
              className={buttonClass("dangerGhost", "icon")}
            >
              {isDeleting ? <PiSpinnerGap className="animate-spin" /> : <PiTrash />}
            </button>
          )}
        </span>
      )}
    </div>
  );
}
