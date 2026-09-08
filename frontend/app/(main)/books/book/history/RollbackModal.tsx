"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { buttonClass } from "@/app/components/ui/button";
import { DialogCard } from "@/app/components/ui/Dialog";
import { FormAlert } from "@/app/components/ui/fields";
import { useBookHistory } from "@/app/hooks/useBookHistory";
import { useModalWindowStore } from "@/app/store/modalWindowStore";

type RollbackModalProps = {
  bookId: string;
  eventId: string;
  date: string;
  onDone: () => void;
};

export default function RollbackModal({ bookId, eventId, date, onDone }: RollbackModalProps) {
  const t = useTranslations("historyPage");
  const tCommon = useTranslations("common");
  const { removeContent } = useModalWindowStore();
  const { restore } = useBookHistory();
  const [isRestoring, setIsRestoring] = useState(false);
  const [error, setError] = useState("");

  const handleConfirm = async () => {
    setError("");
    setIsRestoring(true);
    const response = await restore(bookId, { event_id: eventId });
    setIsRestoring(false);
    if (response?.success) {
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
