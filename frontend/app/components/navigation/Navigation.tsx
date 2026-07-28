"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import Logo from "./Logo";
import LanguageSwitcher from "./LanguageSwitcher";
import UserSkeleton from "./UserSkeleton";
import { useAuth } from "@/app/hooks/useAuth";
import { handleLogout as apiLogout } from "@/app/services/authorization/authApi";
import { removeToken } from "@/app/libs/auth";
import { getRoleLabel } from "@/app/libs/roles";
import { canAccessDashboard } from "@/app/libs/permissions";
import { Avatar } from "@/app/components/ui/bits";
import { buttonClass } from "@/app/components/ui/button";
import { PiCaretDown, PiList, PiSignOut, PiX } from "react-icons/pi";

export default function Navbar() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations("nav");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isBurgerOpen, setIsBurgerOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const handleLogout = async () => {
    await apiLogout();
    removeToken();
    setIsMenuOpen(false);
    router.push("/auth/login");
  };

  useEffect(() => {
    if (!isMenuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setIsMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [isMenuOpen]);

  // Одна ссылка «Книги» не нужна: туда ведёт знак слева
  const links = canAccessDashboard(user)
    ? [
        { href: "/books", label: t("books") },
        { href: "/dashboard", label: t("dashboard") },
      ]
    : [];

  const linkClass = (href: string) =>
    `rounded-[10px] px-3.5 py-2 text-[15px] font-medium transition-colors ${
      pathname.startsWith(href) ? "bg-ice text-blue-800" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    }`;

  const who = user && (
    <span className="min-w-0 text-left">
      <span className="block truncate text-sm font-semibold leading-tight">{user.name || user.email}</span>
      <span className="mt-0.5 block truncate text-xs text-slate-600">{getRoleLabel(user)}</span>
    </span>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-6 px-5 sm:px-8">
        <div className="flex items-center gap-8">
          <Logo />
          {links.length > 0 && (
            <nav className="hidden items-center gap-1 md:flex">
              {links.map((link) => (
                <Link key={link.href} href={link.href} className={linkClass(link.href)}>
                  {link.label}
                </Link>
              ))}
            </nav>
          )}
        </div>

        <div className="hidden items-center gap-4 md:flex">
          <LanguageSwitcher />
          {loading ? (
            <UserSkeleton />
          ) : user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                aria-expanded={isMenuOpen}
                onClick={() => setIsMenuOpen((open) => !open)}
                className="flex max-w-60 items-center gap-2.5 rounded-[10px] p-1 pr-2.5 transition-colors hover:bg-slate-100"
              >
                <Avatar id={user.id} />
                {who}
                <PiCaretDown className={`size-4 shrink-0 text-slate-500 transition-transform ${isMenuOpen ? "rotate-180" : ""}`} />
              </button>
              {isMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-float">
                  <span className="block truncate px-3 py-2 text-sm text-slate-600">{user.email}</span>
                  <button type="button" onClick={handleLogout} className={buttonClass("ghost", "md", "w-full !justify-start !px-3")}>
                    <PiSignOut className="size-5" />
                    {t("logout")}
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </div>

        <button
          type="button"
          aria-label={t("menu")}
          aria-expanded={isBurgerOpen}
          onClick={() => setIsBurgerOpen((open) => !open)}
          className={buttonClass("ghost", "icon", "!size-11 !text-2xl md:hidden")}
        >
          {isBurgerOpen ? <PiX /> : <PiList />}
        </button>
      </div>

      {isBurgerOpen && (
        <div className="absolute inset-x-0 top-full space-y-4 border-b border-slate-200 bg-white px-5 py-5 shadow-float md:hidden">
          <div className="flex items-center justify-between gap-4">
            {user ? (
              <span className="flex min-w-0 items-center gap-3">
                <Avatar id={user.id} className="size-11" />
                {who}
              </span>
            ) : (
              <UserSkeleton />
            )}
            <LanguageSwitcher />
          </div>
          {links.length > 0 && (
            <nav className="flex flex-col gap-1">
              {links.map((link) => (
                <Link key={link.href} href={link.href} onClick={() => setIsBurgerOpen(false)} className={linkClass(link.href)}>
                  {link.label}
                </Link>
              ))}
            </nav>
          )}
          {user && (
            <button type="button" onClick={handleLogout} className={buttonClass("secondary", "md", "w-full")}>
              <PiSignOut className="size-5" />
              {t("logout")}
            </button>
          )}
        </div>
      )}
    </header>
  );
}
