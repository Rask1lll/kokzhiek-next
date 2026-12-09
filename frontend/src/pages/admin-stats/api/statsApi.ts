import { request } from "@/shared/api";

export type Stats = {
  totals: {
    users: number;
    books: number;
    chapters: number;
    activation_keys: number;
  };
  users_by_role: { role: string; alias: string; count: number }[];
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

export const getStats = () => request<Stats>("/admin/stats");
