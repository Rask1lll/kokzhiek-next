"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useSections } from "@/app/hooks/useSections";
import NameDialog from "./NameDialog";

export default function CreateSectionModalWindow() {
  const t = useTranslations("chapters");
  const bookId = useSearchParams().get("book") ?? "";
  const { createSection } = useSections(bookId);

  return (
    <NameDialog
      title={t("createSectionTitle")}
      label={t("sectionTitlePlaceholder")}
      submitLabel={t("create")}
      onSubmit={async (name) => Boolean((await createSection(name))?.success)}
    />
  );
}
