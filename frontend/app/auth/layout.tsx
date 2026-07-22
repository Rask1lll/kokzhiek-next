import type { ReactNode } from "react";
import AuthMosaic from "@/app/components/auth/AuthMosaic";
import BrandMark from "@/app/components/mosaic/BrandMark";
import LanguageSwitcher from "@/app/components/navigation/LanguageSwitcher";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-white min-[900px]:grid min-[900px]:grid-cols-[1.1fr_1fr]">
      <div className="min-[900px]:sticky min-[900px]:top-0 min-[900px]:h-dvh">
        <AuthMosaic />
      </div>

      <div className="flex flex-col px-5 sm:px-8 min-[900px]:min-h-dvh">
        <header className="flex items-center justify-between py-5">
          <span className="flex items-center gap-3 text-lg font-bold tracking-tight">
            <BrandMark className="size-9" />
            Көкжиек
          </span>
          <LanguageSwitcher />
        </header>

        <main className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center pb-16 pt-8">
          {children}
        </main>
      </div>
    </div>
  );
}
