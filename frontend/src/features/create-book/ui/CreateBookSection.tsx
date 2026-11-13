"use client";

import { useTranslations } from "next-intl";
import { PiPlus } from "react-icons/pi";
import { canCreateBooks, useAuth } from "@/entities/user";
import { useModalWindowStore } from "@/shared/lib/modal";
import { buttonClass } from "@/shared/ui/button";
import { SoftHero } from "@/shared/ui/mosaic";
import { CreateBookModal } from "./CreateBookModal";

export function CreateBookButton() {
  const { addContent } = useModalWindowStore();
  const t = useTranslations("books");
  return (
    <button type="button" onClick={() => addContent(<CreateBookModal />)} className={buttonClass("primary", "lg")}>
      <PiPlus className="size-5" />
      {t("create")}
    </button>
  );
}

export function CreateBookSection() {
  const { user } = useAuth();
  const canCreate = canCreateBooks(user);
  const t = useTranslations("books");

  return (
    <header className="relative isolate flex min-h-52 flex-col items-start justify-center overflow-hidden rounded-3xl bg-[#e1edff] px-6 py-7 max-sm:justify-start max-sm:pb-36 sm:px-10">
      <SoftHero className="absolute inset-x-0 bottom-0 -z-10 h-32 w-full sm:h-full" />
      <h1 className="text-balance text-[34px] font-bold leading-tight tracking-[-0.03em] sm:text-[44px]">
        {canCreate ? t("myBooks") : t("title")}
      </h1>
      <p className="mt-1 max-w-[34ch] text-base text-slate-700">{t("library")}</p>
      {canCreate && (
        <div className="mt-5">
          <CreateBookButton />
        </div>
      )}
    </header>
  );
}
