"use client";

import Image from "next/image";
import type { QuestionOption } from "@/entities/question";
import type { useTaskOptions } from "../model/useTaskOptions";
import { ImageUploadButton, RemoveImageButton } from "./OptionRow";

type PairCardEditorProps = {
  option: QuestionOption;
  placeholder: string;
  minHeight: number;
  spellCheck: boolean;
  actions: ReturnType<typeof useTaskOptions>;
};

/** Одна сторона пары, выглядит как карточка у ученика */
export function PairCardEditor({ option, placeholder, minHeight, spellCheck, actions }: PairCardEditorProps) {
  return (
    <div
      className="group relative flex min-w-0 flex-col items-center justify-center rounded-xl border-2 border-slate-200 bg-white p-2"
      style={{ minHeight }}
    >
      {option.image_url && (
        <div className="relative w-full flex-1 min-h-0 mb-2 max-h-[60%]">
          <Image
            src={option.image_url}
            alt={option.body}
            fill
            className="object-contain rounded"
            unoptimized
          />
          <RemoveImageButton onClick={() => option.id && actions.removeImage(option.id)} />
        </div>
      )}

      <input
        spellCheck={spellCheck}
        type="text"
        value={option.body}
        onChange={(e) => actions.setBody(option.id, e.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-lg bg-transparent text-center text-base outline-none placeholder:text-slate-500 focus:ring-2 focus:ring-blue-700/40"
      />

      {!option.image_url && (
        <ImageUploadButton onUpload={(file) => option.id && actions.uploadImage(option.id, file)} />
      )}
    </div>
  );
}
