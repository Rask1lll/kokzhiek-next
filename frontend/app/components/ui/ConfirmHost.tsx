"use client";

import { useTranslations } from "next-intl";
import { useConfirmStore } from "@/app/libs/dialogs";
import { buttonClass } from "./button";
import { Dialog } from "./Dialog";

/** Одно окно подтверждения на весь сайт, его открывает confirmDelete() */
export default function ConfirmHost() {
  const { message, answer } = useConfirmStore();
  const t = useTranslations("common");
  if (!message) return null;
  return (
    <Dialog
      onClose={() => answer(false)}
      title={t("confirmTitle")}
      footer={
        <>
          <button type="button" onClick={() => answer(false)} className={buttonClass("secondary")}>
            {t("cancel")}
          </button>
          <button type="button" onClick={() => answer(true)} className={buttonClass("danger")}>
            {t("delete")}
          </button>
        </>
      }
    >
      <p className="text-base leading-relaxed text-slate-700">{message}</p>
    </Dialog>
  );
}
