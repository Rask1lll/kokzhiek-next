"use client";

import { useTranslations } from "next-intl";
import { useId, useState, type ReactNode } from "react";
import { buttonClass } from "@/app/components/ui/button";
import { DialogCard } from "@/app/components/ui/Dialog";
import { FormAlert, TextField } from "@/app/components/ui/fields";
import { useModalWindowStore } from "@/app/store/modalWindowStore";

type NameDialogProps = {
  title: string;
  label: string;
  initial?: string;
  submitLabel: string;
  /** true - сохранено, окно закрывается */
  onSubmit: (name: string) => Promise<boolean>;
  children?: ReactNode;
};

/** Окно с одним названием: создать или переименовать главу и раздел */
export default function NameDialog({ title, label, initial = "", submitLabel, onSubmit, children }: NameDialogProps) {
  const t = useTranslations("chapters");
  const formId = useId();
  const { removeContent } = useModalWindowStore();
  const [name, setName] = useState(initial);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    const value = name.trim();
    if (!value || isSaving) return;
    setIsSaving(true);
    setError("");
    const saved = await onSubmit(value);
    setIsSaving(false);
    if (saved) removeContent();
    else setError(t("createError"));
  };

  return (
    <DialogCard
      title={title}
      footer={
        <>
          <button type="button" onClick={removeContent} className={buttonClass("secondary")}>
            {t("cancel")}
          </button>
          <button type="submit" form={formId} disabled={isSaving || !name.trim()} className={buttonClass()}>
            {submitLabel}
          </button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="space-y-5"
      >
        <TextField label={label} spellCheck autoFocus value={name} onChange={(e) => setName(e.target.value)} />
        {children}
        <FormAlert>{error}</FormAlert>
      </form>
    </DialogCard>
  );
}
