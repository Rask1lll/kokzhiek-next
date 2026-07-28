"use client";

import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import Cookies from "js-cookie";

const LOCALES = [
  { code: "kk", label: "ҚАЗ", name: "Қазақ тілі" },
  { code: "ru", label: "РУС", name: "Русский" },
];

export default function LanguageSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const setLocale = (newLocale: string) => {
    Cookies.set("locale", newLocale, { expires: 365 });
    startTransition(() => {
      router.refresh();
    });
  };

  return (
    <div className="flex h-10 shrink-0 items-center gap-1 rounded-[10px] border border-slate-200 p-1">
      {LOCALES.map(({ code, label, name }) => (
        <button
          key={code}
          type="button"
          lang={code}
          title={name}
          aria-label={name}
          aria-pressed={locale === code}
          disabled={isPending}
          onClick={() => setLocale(code)}
          className={`h-full rounded-md px-3 text-[13px] font-semibold transition-colors ${
            locale === code ? "bg-ice text-blue-800" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
