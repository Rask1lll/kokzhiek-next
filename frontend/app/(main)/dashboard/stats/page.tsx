"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { getAuthHeaders } from "@/app/libs/auth";
import { OpenBook, Shelf, Tumar, Yurt } from "@/app/components/mosaic/tiles";
import { PageHeader } from "@/app/components/ui/bits";
import { TableSkeleton } from "@/app/components/ui/DataTable";
import { FormAlert } from "@/app/components/ui/fields";

type UserByRole = {
  role: string;
  alias: string;
  count: number;
};

type Stats = {
  totals: {
    users: number;
    books: number;
    chapters: number;
    activation_keys: number;
  };
  users_by_role: UserByRole[];
  books_by_status: {
    draft: number;
    pending: number;
    published: number;
    archived: number;
  };
  activation_keys: {
    total: number;
    used: number;
    available: number;
  };
  recent_30_days: {
    registrations: number;
    books_created: number;
  };
};

export default function StatsPage() {
  const t = useTranslations("statsPage");
  const tStatus = useTranslations("status");
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_SERVER_URL}/api/v1/admin/stats`,
          {
            headers: getAuthHeaders(),
          }
        );
        const data = await res.json();
        if (res.ok) {
          setStats(data.data || data);
        }
      } catch {
        console.error("Failed to fetch stats");
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading || !stats) {
    return (
      <div>
        <PageHeader title={t("title")} />
        <div className="mt-6">{loading ? <TableSkeleton /> : <FormAlert>{t("loadError")}</FormAlert>}</div>
      </div>
    );
  }

  const totals = [
    { label: t("users"), value: stats.totals.users, Tile: Yurt },
    { label: t("books"), value: stats.totals.books, Tile: Shelf },
    { label: t("chapters"), value: stats.totals.chapters, Tile: OpenBook },
    { label: t("keys"), value: stats.totals.activation_keys, Tile: Tumar },
  ];

  const roleLabels: Record<string, string> = {
    admin: t("admins"),
    author: t("authors"),
    teacher: t("teachers"),
    student: t("students"),
  };

  return (
    <div>
      <PageHeader title={t("title")} />

      <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-6 lg:grid-cols-4">
        {totals.map(({ label, value, Tile }) => (
          <div key={label} className="flex items-center gap-4">
            <svg viewBox="0 0 100 100" className="size-14 shrink-0 rounded-xl sm:size-16" aria-hidden="true">
              <Tile x={0} y={0} />
            </svg>
            <div className="flex flex-col-reverse">
              <dt className="text-sm text-slate-600">{label}</dt>
              <dd className="text-[28px] font-bold leading-tight tracking-tight">{value}</dd>
            </div>
          </div>
        ))}
      </dl>

      {stats.recent_30_days && (
        <p className="mt-8 rounded-2xl bg-ice px-5 py-4 text-base text-ink">
          <span className="font-semibold">{t("last30")}:</span> <b>{stats.recent_30_days.registrations}</b> {t("newUsers")},{" "}
          <b>{stats.recent_30_days.books_created}</b> {t("newBooks")}
        </p>
      )}

      <div className="mt-10 grid gap-x-12 gap-y-10 lg:grid-cols-2">
        {stats.users_by_role?.length > 0 && (
          <BarList
            title={t("usersByRole")}
            total={stats.totals.users}
            rows={stats.users_by_role.map((item) => ({ label: roleLabels[item.alias] || item.role, count: item.count }))}
          />
        )}
        {stats.books_by_status && (
          <BarList
            title={t("booksByStatus")}
            total={stats.totals.books}
            rows={Object.entries(stats.books_by_status).map(([status, count]) => ({ label: tStatus(status), count }))}
          />
        )}
        {stats.activation_keys && (
          <BarList
            title={t("activationKeys")}
            total={stats.activation_keys.total}
            rows={[
              { label: t("keysUsed"), count: stats.activation_keys.used },
              { label: t("keysAvailable"), count: stats.activation_keys.available },
            ]}
          />
        )}
      </div>
    </div>
  );
}

function BarList({ title, total, rows }: { title: string; total: number; rows: { label: string; count: number }[] }) {
  return (
    <section>
      <h2 className="text-lg font-semibold">{title}</h2>
      <ul className="mt-4 space-y-4">
        {rows.map(({ label, count }) => {
          const percent = Math.round((count / (total || 1)) * 100);
          return (
            <li key={label}>
              <div className="flex items-baseline justify-between gap-4 text-[15px]">
                <span>{label}</span>
                <span className="tabular-nums text-slate-600">
                  <b className="font-semibold text-slate-900">{count}</b> ({percent}%)
                </span>
              </div>
              <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-blue-700" style={{ width: `${percent}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
