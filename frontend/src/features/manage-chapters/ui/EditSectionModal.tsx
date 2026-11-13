"use client";

import { useTranslations } from "next-intl";
import { useSections } from "@/entities/chapter";
import { useSearchParams } from "@/shared/lib/navigation";
import { NameDialog } from "./NameDialog";

type EditSectionModalProps = {
  sectionId: string;
  currentTitle: string;
};

export function EditSectionModal({ sectionId, currentTitle }: EditSectionModalProps) {
  const t = useTranslations("chapters");
  const bookId = useSearchParams().get("book") ?? "";
  const { updateSection } = useSections(bookId);

  return (
    <NameDialog
      title={t("renameSection")}
      label={t("sectionTitlePlaceholder")}
      initial={currentTitle}
      submitLabel={t("save")}
      onSubmit={async (name) => name === currentTitle || Boolean(await updateSection(sectionId, name))}
    />
  );
}
