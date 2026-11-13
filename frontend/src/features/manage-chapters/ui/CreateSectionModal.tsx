"use client";

import { useTranslations } from "next-intl";
import { useSections } from "@/entities/chapter";
import { useSearchParams } from "@/shared/lib/navigation";
import { NameDialog } from "./NameDialog";

export function CreateSectionModal() {
  const t = useTranslations("chapters");
  const bookId = useSearchParams().get("book") ?? "";
  const { createSection } = useSections(bookId);

  return (
    <NameDialog
      title={t("createSectionTitle")}
      label={t("sectionTitlePlaceholder")}
      submitLabel={t("create")}
      onSubmit={(name) => createSection(name)}
    />
  );
}
