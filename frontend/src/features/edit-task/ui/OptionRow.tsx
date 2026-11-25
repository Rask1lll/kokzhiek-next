"use client";

import { type ReactNode, useRef } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { PiCaretDown, PiCaretUp, PiImage, PiTrash, PiX } from "react-icons/pi";
import type { QuestionOption } from "@/entities/question";
import type { useTaskOptions } from "../model/useTaskOptions";

const iconButton =
  "grid size-9 shrink-0 place-items-center rounded-lg text-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30";
const removeButton =
  "grid size-9 shrink-0 place-items-center rounded-lg text-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700";

export const inputClass =
  "flex-1 h-11 min-w-0 rounded-[10px] border border-slate-300 bg-white px-3.5 text-base outline-none transition-[border-color,box-shadow] placeholder:text-slate-500 focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20";

export function ImageUploadButton({ onUpload }: { onUpload: (file: File) => void }) {
  const t = useTranslations("taskEditor");
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onUpload(file);
          // Чтобы тот же файл можно было выбрать ещё раз
          e.target.value = "";
        }}
        className="hidden"
      />
      <button type="button" onClick={() => inputRef.current?.click()} className={iconButton} title={t("addImage")}>
        <PiImage className="w-4 h-4" />
      </button>
    </>
  );
}

export function RemoveImageButton({ onClick }: { onClick: () => void }) {
  const t = useTranslations("taskEditor");
  return (
    <button
      type="button"
      onClick={onClick}
      className="absolute -right-2 -top-2 grid size-8 place-items-center rounded-lg border border-slate-300 bg-white text-slate-600 transition-colors hover:border-red-700 hover:text-red-700"
      title={t("removeImage")}
    >
      <PiTrash className="w-3 h-3" />
    </button>
  );
}

type OptionRowProps = {
  option: QuestionOption;
  index: number;
  actions: ReturnType<typeof useTaskOptions>;
  placeholder: string;
  removeTitle: string;
  /** Номер или отметка правильного ответа слева */
  children: ReactNode;
};

/** Вариант ответа: текст, картинка, порядок, удаление */
export function OptionRow({ option, index, actions, placeholder, removeTitle, children }: OptionRowProps) {
  const t = useTranslations("taskEditor");
  const { id } = option;

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-2">
      <div className="flex items-center gap-2">
        {children}
        <input
          spellCheck
          type="text"
          value={option.body || ""}
          onChange={(e) => actions.setBody(id, e.target.value)}
          placeholder={placeholder}
          className={`${inputClass} basis-40`}
        />
        <ImageUploadButton onUpload={(file) => id && actions.uploadImage(id, file)} />
        <button
          type="button"
          onClick={() => actions.move(id, -1)}
          disabled={index === 0}
          className={iconButton}
          title={t("moveUp")}
        >
          <PiCaretUp className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => actions.move(id, 1)}
          disabled={index === actions.options.length - 1}
          className={iconButton}
          title={t("moveDown")}
        >
          <PiCaretDown className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => actions.remove(id)} className={removeButton} title={removeTitle}>
          <PiX className="w-4 h-4" />
        </button>
      </div>

      {option.image_url && (
        <div className="relative ml-8 mt-1 w-fit">
          <div className="relative h-40 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white">
            <Image src={option.image_url} alt={option.body || ""} fill className="object-contain" unoptimized />
          </div>
          <RemoveImageButton onClick={() => id && actions.removeImage(id)} />
        </div>
      )}
    </div>
  );
}
