"use client";

import { useTranslations } from "next-intl";
import { useChapters } from "@/entities/chapter";
import { useSearchParams } from "@/shared/lib/navigation";
import { NameDialog } from "./NameDialog";

type EditChapterModalProps = {
  chapterId: string;
  currentTitle: string;
};

export function EditChapterModal({ chapterId, currentTitle }: EditChapterModalProps) {
  const t = useTranslations("chapters");
  const bookId = useSearchParams().get("book") ?? "";
  const { updateChapter } = useChapters(bookId);

  return (
    <NameDialog
      title={t("edit")}
      label={t("name")}
      initial={currentTitle}
      submitLabel={t("save")}
      onSubmit={async (name) => name === currentTitle || Boolean(await updateChapter(chapterId, name))}
    />
  );
}
