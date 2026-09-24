"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { PiCheckBold } from "react-icons/pi";

type ChoiceListProps = {
  type: "radio" | "checkbox";
  name: string;
  options: { id?: number; body: string; image_url?: string | null; order?: number }[];
  isSelected: (id: number) => boolean;
  onSelect: (id: number) => void;
};

const LETTERS = "АБВГДЕЖЗИКЛМНОПРСТ";

/** Варианты ответа: нажимается вся карточка, буква слева показывает выбор */
export default function ChoiceList({ type, name, options, isSelected, onSelect }: ChoiceListProps) {
  const t = useTranslations("taskView");
  return (
    <div className="space-y-2.5" role={type === "radio" ? "radiogroup" : "group"}>
      {options.map((option, index) => {
        const selected = option.id !== undefined && isSelected(option.id);
        return (
          <label
            key={option.id ?? option.order}
            className={`flex cursor-pointer items-start gap-3.5 rounded-xl border-2 p-3 transition-colors has-focus-visible:ring-3 has-focus-visible:ring-blue-700/30 sm:p-3.5 ${
              selected ? "border-blue-700 bg-ice/60" : "border-slate-200 bg-white hover:border-sky hover:bg-ice/25"
            }`}
          >
            <input
              type={type}
              name={name}
              checked={selected}
              onChange={() => option.id !== undefined && onSelect(option.id)}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className={`grid size-9 shrink-0 place-items-center text-base font-bold transition-colors ${
                type === "radio" ? "rounded-full" : "rounded-[10px]"
              } ${selected ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-600"}`}
            >
              {selected ? <PiCheckBold /> : (LETTERS[index] ?? index + 1)}
            </span>
            <span className="min-w-0 flex-1 space-y-2 pt-1">
              {option.body && <span className="block text-lg leading-snug text-slate-900 wrap-anywhere sm:text-xl">{option.body}</span>}
              {option.image_url && (
                <span className="relative block h-56 w-full max-w-md overflow-hidden rounded-[10px] bg-white">
                  <Image src={option.image_url} alt={option.body || t("optionImage")} fill className="object-contain object-left" unoptimized />
                </span>
              )}
            </span>
          </label>
        );
      })}
    </div>
  );
}
