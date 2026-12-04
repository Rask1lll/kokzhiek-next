"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { buttonClass } from "@/shared/ui/button";
import { Dialog } from "@/shared/ui/dialog";
import { TextField } from "@/shared/ui/fields";

type GlossaryWordDialogProps = {
  word: string;
  translation: string;
  isNew: boolean;
  onSave: (word: string, translation: string) => Promise<void>;
  onClose: () => void;
};

export function GlossaryWordDialog({ isNew, onSave, onClose, ...initial }: GlossaryWordDialogProps) {
  const t = useTranslations("glossary");
  const [word, setWord] = useState(initial.word);
  const [translation, setTranslation] = useState(initial.translation);
  const [saving, setSaving] = useState(false);
  const canSave = !saving && word.trim() !== "" && translation.trim() !== "";

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    await onSave(word.trim(), translation.trim());
    setSaving(false);
  };

  return (
    <Dialog
      title={t(isNew ? "addWord" : "editWord")}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={buttonClass("secondary")}>
            {t("cancel")}
          </button>
          <button type="button" onClick={save} disabled={!canSave} className={buttonClass()}>
            {t(saving ? "saving" : "save")}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <TextField label={t("word")} value={word} onChange={(e) => setWord(e.target.value)} disabled={!isNew} />
        <TextField
          label={t("translation")}
          value={translation}
          onChange={(e) => setTranslation(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && save()}
          autoFocus
        />
      </div>
    </Dialog>
  );
}
