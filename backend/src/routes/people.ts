import { and, asc, desc, eq, gt, inArray, isNotNull, isNull, lte, or, sql } from "drizzle-orm";
import { Router, type Request } from "express";
import { z } from "zod";
import { contains, db } from "../db/index.js";
import { activationKeys, books, chapters, schools, tokens, users } from "../db/schema.js";
import { BOOK_STATUSES, ROLES } from "../lib/constants.js";
import { hashPassword, randomKey } from "../lib/crypto.js";
import { AppError, fieldError, idParam, notFound, ok, parse } from "../lib/http.js";
import { localeOf, roleOut, t, type Locale } from "../lib/i18n.js";
import { id, newPassword, optionalQuery } from "../lib/schemas.js";
import { requireRole, type User } from "../services/auth.js";
import { getSettings, saveSettings } from "../services/settings.js";

export const peopleRouter = Router();

async function setPassword(userId: number, password: string) {
  await db.update(users).set({ password_hash: await hashPassword(password) }).where(eq(users.id, userId));
  await db.delete(tokens).where(eq(tokens.user_id, userId));
}

// ---------- Школа ----------

const schoolAdmin = requireRole("school_admin");
const roleType = z.enum(["student", "teacher"]);

function schoolOf(req: Request): number {
  if (!req.user.school_id) throw new AppError(403, "no_school");
  return req.user.school_id;
}

const keyOut = (key: typeof activationKeys.$inferSelect, user: User | null) => ({
  id: key.id,
  key: key.key,
  role_type: key.role_type,
  is_used: key.used_at !== null,
  used_at: key.used_at,
  expires_at: key.expires_at,
  created_at: key.created_at,
  user: user && { id: user.id, name: user.name, email: user.email },
});

peopleRouter.get("/activation-keys", schoolAdmin, async (req, res) => {
  const query = parse(
    z.object({ role_type: optionalQuery(roleType), status: optionalQuery(z.enum(["active", "used", "expired"])) }),
    req.query,
  );
  const now = new Date();
  const byStatus = {
    active: and(
      isNull(activationKeys.used_at),
      or(isNull(activationKeys.expires_at), gt(activationKeys.expires_at, now)),
    ),
    used: isNotNull(activationKeys.used_at),
    expired: and(isNull(activationKeys.used_at), lte(activationKeys.expires_at, now)),
  };
  const rows = await db
    .select({ key: activationKeys, user: users })
    .from(activationKeys)
    .leftJoin(users, eq(users.id, activationKeys.used_by))
    .where(
      and(
        eq(activationKeys.school_id, schoolOf(req)),
        query.role_type && eq(activationKeys.role_type, query.role_type),
        query.status && byStatus[query.status],
      ),
    )
    .orderBy(desc(activationKeys.id));
  ok(res, rows.map((r) => keyOut(r.key, r.user)));
});

/** Дата без времени ("2027-01-31") - ключ действует до конца этого дня. */
const expiresAt = z
  .string()
  .trim()
  .transform((v) => new Date(/^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v}T23:59:59.999Z` : v))
  .refine((d) => !Number.isNaN(d.getTime()), "v_invalid")
  .refine((d) => Number.isNaN(d.getTime()) || d > new Date(), "v_date_past");

peopleRouter.post("/activation-keys", schoolAdmin, async (req, res) => {
  const body = parse(
    z.object({ role_type: roleType, expires_at: z.preprocess((v) => v || undefined, expiresAt.optional()) }),
    req.body,
  );
  const [key] = await db
    .insert(activationKeys)
    .values({ key: randomKey(), role_type: body.role_type, school_id: schoolOf(req), expires_at: body.expires_at })
    .returning();
  ok(res, [keyOut(key!, null)], 201);
});

peopleRouter.delete("/activation-keys/:id", schoolAdmin, async (req, res) => {
  const mine = and(eq(activationKeys.id, idParam(req)), eq(activationKeys.school_id, schoolOf(req)));
  const [deleted] = await db.delete(activationKeys).where(and(mine, isNull(activationKeys.used_at))).returning();
  if (!deleted) {
    const [exists] = await db.select().from(activationKeys).where(mine);
    throw exists ? new AppError(400, "key_used") : notFound();
  }
  ok(res);
});

peopleRouter.get("/school/members", requireRole("school_admin", "teacher"), async (req, res) => {
  const { role } = parse(z.object({ role: optionalQuery(roleType) }), req.query);
  // Учитель видит только учеников
  const visible = req.user.role === "teacher" ? ["student"] : ["teacher", "student"];
  const roles = role ? visible.filter((r) => r === role) : visible;
  const rows = await db
    .select()
    .from(users)
    .where(and(eq(users.school_id, schoolOf(req)), inArray(users.role, roles)))
    .orderBy(asc(users.name), asc(users.id));
  const locale = localeOf(req);
  ok(
    res,
    rows.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: roleOut(u.role, locale),
      created_at: u.created_at,
      updated_at: u.updated_at,
    })),
  );
});

peopleRouter.post("/school/members/:userId/reset-password", schoolAdmin, async (req, res) => {
  const userId = idParam(req, "userId");
  const [member] = await db
    .select()
    .from(users)
    .where(
      and(eq(users.id, userId), eq(users.school_id, schoolOf(req)), inArray(users.role, ["teacher", "student"])),
    );
  if (!member) throw notFound();
  await setPassword(userId, parse(newPassword, req.body).password);
  ok(res, { message: t(localeOf(req), "password_changed") });
});

// ---------- Админка ----------

const admin = requireRole("admin");

const adminRole = (alias: string, locale: Locale) => {
  const role = roleOut(alias, locale);
  return { id: role.id, alias: role.alias, name: role.name, label: role.label };
};
const adminUser = (user: User, locale: Locale) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: adminRole(user.role, locale),
  created_at: user.created_at,
});

peopleRouter.get("/admin/users", admin, async (req, res) => {
  const query = parse(
    z.object({ search: optionalQuery(z.string().trim().max(255)), role_id: optionalQuery(z.coerce.number().int()) }),
    req.query,
  );
  const role = query.role_id && (ROLES.find((r) => r.id === query.role_id)?.alias ?? "");
  const rows = await db
    .select()
    .from(users)
    .where(
      and(
        role !== undefined && role !== 0 ? eq(users.role, role) : undefined,
        query.search ? or(contains(users.name, query.search), contains(users.email, query.search)) : undefined,
      ),
    )
    .orderBy(desc(users.id));
  ok(res, rows.map((u) => adminUser(u, localeOf(req))));
});

peopleRouter.get("/admin/roles", admin, (req, res) =>
  ok(res, ROLES.map((r) => adminRole(r.alias, localeOf(req)))),
);

peopleRouter.patch("/admin/users/:id/role", admin, async (req, res) => {
  const userId = idParam(req);
  const { role_id } = parse(z.object({ role_id: id }), req.body);
  const role = ROLES.find((r) => r.id === role_id);
  if (!role) throw fieldError("role_id", "v_invalid");
  // Иначе последний админ мог бы случайно закрыть себе доступ
  if (userId === req.user.id) throw new AppError(403, "self_role");
  const user = await db.transaction(async (tx) => {
    const [current] = await tx.select().from(users).where(eq(users.id, userId));
    if (!current) throw notFound();
    let schoolId = current.school_id;
    if (role.alias === "school_admin" && !schoolId) {
      const [school] = await tx.insert(schools).values({ name: current.name }).returning();
      schoolId = school!.id;
    }
    const [updated] = await tx
      .update(users)
      .set({ role: role.alias, school_id: schoolId })
      .where(eq(users.id, userId))
      .returning();
    return updated!;
  });
  ok(res, adminUser(user, localeOf(req)));
});

peopleRouter.post("/admin/users/:id/reset-password", admin, async (req, res) => {
  const userId = idParam(req);
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user) throw notFound();
  await setPassword(userId, parse(newPassword, req.body).password);
  ok(res, { message: t(localeOf(req), "password_changed") });
});

peopleRouter.get("/admin/stats", admin, async (req, res) => {
  const locale = localeOf(req);
  const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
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
  const sum = (rows: { count: number }[]) => rows.reduce((total, r) => total + r.count, 0);
  ok(res, {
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
  });
});

peopleRouter.get("/settings", admin, async (_req, res) => ok(res, await getSettings()));

peopleRouter.put("/settings", admin, async (req, res) => {
  const body = parse(
    z.object({
      site_name: z.string().trim().min(1).max(255),
      site_description: z.string().trim().max(2000),
      registration_enabled: z.boolean(),
      require_registration_key: z.boolean(),
      default_user_role: z.enum(["student", "teacher"]),
      max_books_per_user: z.number().int().min(1).max(100_000),
      max_chapters_per_book: z.number().int().min(1).max(100_000),
    }),
    req.body,
  );
  ok(res, await saveSettings(body));
});
