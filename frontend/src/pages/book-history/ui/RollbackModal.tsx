"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { useModalWindowStore } from "@/shared/lib/modal";
import { buttonClass } from "@/shared/ui/button";
import { DialogCard } from "@/shared/ui/dialog";
import { FormAlert } from "@/shared/ui/fields";
import { restoreBook } from "../api/bookHistoryApi";

type RollbackModalProps = {
  bookId: string;
  eventId: string;
  date: string;
  onDone: () => void;
};

export function RollbackModal({ bookId, eventId, date, onDone }: RollbackModalProps) {
  const t = useTranslations("historyPage");
  const tCommon = useTranslations("common");
  const { removeContent } = useModalWindowStore();
  const [isRestoring, setIsRestoring] = useState(false);
  const [error, setError] = useState("");

  const handleConfirm = async () => {
    setError("");
    setIsRestoring(true);
    const { success } = await restoreBook(bookId, eventId);
    setIsRestoring(false);
    if (success) {
      removeContent();
      onDone();
    } else {
      setError(t("restoreError"));
    }
  };

  return (
    <DialogCard
      title={t("confirmTitle")}
      footer={
        <>
          <button type="button" onClick={removeContent} className={buttonClass("secondary")}>
            {tCommon("cancel")}
          </button>
          <button type="button" onClick={handleConfirm} disabled={isRestoring} className={buttonClass()}>
            {isRestoring ? t("restoring") : t("restore")}
          </button>
        </>
      }
    >
      <p className="text-base leading-relaxed text-slate-700">{t("confirmText", { date })}</p>
      {error && (
        <div className="mt-4">
          <FormAlert>{error}</FormAlert>
        </div>
      )}
    </DialogCard>
  );
}
