"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useChapters, useChaptersStore } from "@/entities/chapter";
import { useSearchParams } from "@/shared/lib/navigation";
import { SelectField } from "@/shared/ui/fields";
import { NameDialog } from "./NameDialog";

export function CreateChapterModal({ defaultSectionId }: { defaultSectionId?: string }) {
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
      onSubmit={(name) => createChapter(name, sectionId ? Number(sectionId) : null)}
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
