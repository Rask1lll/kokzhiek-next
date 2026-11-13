"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useSections } from "@/app/hooks/useSections";
import NameDialog from "./NameDialog";

type EditSectionModalProps = {
  sectionId: string;
  currentTitle: string;
};

export default function EditSectionModal({ sectionId, currentTitle }: EditSectionModalProps) {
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
