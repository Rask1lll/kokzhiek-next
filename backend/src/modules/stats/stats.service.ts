import { gt, sql } from "drizzle-orm";
import { BOOK_STATUSES, ROLES } from "../../shared/constants.js";
import { db } from "../../shared/db/index.js";
import { activationKeys, books, chapters, users } from "../../shared/db/schema.js";
import type { Locale } from "../../shared/i18n.js";

const MONTH_MS = 30 * 24 * 60 * 60 * 1000;

const sum = (rows: { count: number }[]) => rows.reduce((total, r) => total + r.count, 0);

export async function siteStats(locale: Locale) {
  const monthAgo = new Date(Date.now() - MONTH_MS);
  const count = sql<number>`count(*)::int`;
  const [byRole, byStatus, [chapterCount], [keys], [newUsers], [newBooks]] = await Promise.all([
    db.select({ alias: users.role, count }).from(users).groupBy(users.role),
    db.select({ status: books.status, count }).from(books).groupBy(books.status),
    db.select({ count }).from(chapters),
    db
      .select({
        total: count,
        used: sql<number>`count(${activationKeys.used_at})::int`,
        available: sql<number>`(count(*) filter (where ${activationKeys.used_at} is null
          and (${activationKeys.expires_at} is null or ${activationKeys.expires_at} > now())))::int`,
      })
      .from(activationKeys),
    db.select({ count }).from(users).where(gt(users.created_at, monthAgo)),
    db.select({ count }).from(books).where(gt(books.created_at, monthAgo)),
  ]);
  return {
    totals: {
      users: sum(byRole),
      books: sum(byStatus),
      chapters: chapterCount!.count,
      activation_keys: keys!.total,
    },
    users_by_role: ROLES.map((r) => ({
      role: r[locale],
      alias: r.alias,
      count: byRole.find((x) => x.alias === r.alias)?.count ?? 0,
    })),
    books_by_status: Object.fromEntries(
      BOOK_STATUSES.map((s) => [s, byStatus.find((x) => x.status === s)?.count ?? 0]),
    ),
    activation_keys: keys,
    recent_30_days: { registrations: newUsers!.count, books_created: newBooks!.count },
  };
}
