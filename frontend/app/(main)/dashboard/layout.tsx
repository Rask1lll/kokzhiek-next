"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAuth } from "@/app/hooks/useAuth";
import { isAdmin } from "@/app/libs/roles";
import { DashboardSection, canAccessSection } from "@/app/libs/permissions";
import { PiChartBar, PiGear, PiKey, PiUsers } from "react-icons/pi";

type SidebarLink = {
  href: string;
  labelKey: string;
  icon: React.ComponentType<{ className?: string }>;
  section: DashboardSection;
};

const mainLinks: SidebarLink[] = [
  { href: "/dashboard/keys", labelKey: "keys", icon: PiKey, section: "keys" },
  { href: "/dashboard/members", labelKey: "members", icon: PiUsers, section: "members" },
  { href: "/dashboard/stats", labelKey: "stats", icon: PiChartBar, section: "stats" },
];

const adminLinks: SidebarLink[] = [
  { href: "/dashboard/admin/users", labelKey: "users", icon: PiUsers, section: "admin_users" },
  { href: "/dashboard/admin/settings", labelKey: "settings", icon: PiGear, section: "admin_settings" },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user } = useAuth();
  const t = useTranslations("dashboard");

  const accessibleMainLinks = mainLinks.filter((link) => canAccessSection(user, link.section));
  const accessibleAdminLinks = isAdmin(user) ? adminLinks.filter((link) => canAccessSection(user, link.section)) : [];

  const renderLink = (link: SidebarLink) => {
    const isActive = pathname === link.href || pathname.startsWith(link.href + "/");
    const Icon = link.icon;
    return (
      <Link
        key={link.href}
        href={link.href}
        aria-current={isActive ? "page" : undefined}
        className={`flex h-10 shrink-0 items-center gap-2.5 whitespace-nowrap rounded-[10px] px-3.5 text-[15px] font-medium transition-colors ${
          isActive ? "bg-ice text-blue-800" : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
        }`}
      >
        <Icon className="size-5" />
        {t(link.labelKey)}
      </Link>
    );
  };

  // На телефоне разделы стоят строкой над страницей и прокручиваются вбок
  return (
    <div className="mx-auto w-full max-w-[1320px] md:flex">
      <aside className="border-b border-slate-200 md:w-60 md:shrink-0 md:border-b-0 md:py-8 md:pl-6">
        <nav aria-label={t("title")} className="flex gap-1 overflow-x-auto px-4 py-2 md:flex-col md:overflow-visible md:p-0">
          {accessibleMainLinks.map(renderLink)}
          {accessibleAdminLinks.length > 0 && (
            <span className="hidden px-3.5 pb-1 pt-5 text-[13px] font-medium text-slate-600 md:block">{t("admin")}</span>
          )}
          {accessibleAdminLinks.map(renderLink)}
        </nav>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 md:py-8 md:pl-10">{children}</main>
    </div>
  );
}
