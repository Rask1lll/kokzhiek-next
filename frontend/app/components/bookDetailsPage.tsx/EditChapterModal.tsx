"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useChapters } from "@/app/hooks/useChapters";
import NameDialog from "./NameDialog";

type EditChapterModalProps = {
  chapterId: string;
  currentTitle: string;
};

export default function EditChapterModal({ chapterId, currentTitle }: EditChapterModalProps) {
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
