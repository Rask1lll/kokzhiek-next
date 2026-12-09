"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { type DashboardSection, getAccessibleSections, useAuth } from "@/entities/user";
import { Loading } from "@/shared/ui/loading";

const PATHS: Record<DashboardSection, string> = {
  keys: "/dashboard/keys",
  members: "/dashboard/members",
  stats: "/dashboard/stats",
  admin_users: "/dashboard/admin/users",
  admin_settings: "/dashboard/admin/settings",
};

/** Открывает первый раздел, доступный этой роли */
export function DashboardPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    const [first] = getAccessibleSections(user);
    router.replace(first ? PATHS[first] : "/books");
  }, [loading, user, router]);

  return <Loading />;
}
