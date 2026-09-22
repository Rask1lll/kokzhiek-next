"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { SelectField } from "@/app/components/ui/fields";
import { useChapters } from "@/app/hooks/useChapters";
import { useChaptersStore } from "@/app/store/chaptersStore";
import NameDialog from "./NameDialog";

export default function CreateChapterModalWindow({ defaultSectionId }: { defaultSectionId?: string }) {
  const t = useTranslations("chapters");
  const [sectionId, setSectionId] = useState(defaultSectionId ?? "");
  const bookId = useSearchParams().get("book") ?? "";
  const { createChapter } = useChapters(bookId);
  const { sections } = useChaptersStore();

  return (
    <NameDialog
      title={t("createTitle")}
      label={t("name")}
      submitLabel={t("create")}
      onSubmit={async (name) => Boolean((await createChapter(name, sectionId ? Number(sectionId) : null))?.success)}
    >
      {sections.length > 0 && (
        <SelectField label={t("section")} value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
          <option value="">{t("noSection")}</option>
          {sections.map((s) => (
            <option key={s.id} value={String(s.id)}>
              {s.title}
            </option>
          ))}
        </SelectField>
      )}
    </NameDialog>
  );
}
