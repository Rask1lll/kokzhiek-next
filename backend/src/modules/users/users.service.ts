import { and, desc, eq, or } from "drizzle-orm";
import { ROLES } from "../../shared/constants.js";
import { hashPassword } from "../../shared/crypto.js";
import type { User } from "../../shared/current-user.js";
import { contains, db, type Tx } from "../../shared/db/index.js";
import { schools, tokens, users } from "../../shared/db/schema.js";
import { AppError, fieldError, notFound } from "../../shared/errors.js";
import type { UsersQuery } from "./users.schemas.js";

export async function listUsers({ search, role_id }: UsersQuery): Promise<User[]> {
  const role = role_id && (ROLES.find((r) => r.id === role_id)?.alias ?? "");
  return db
    .select()
    .from(users)
    .where(
      and(
        role !== undefined && role !== 0 ? eq(users.role, role) : undefined,
        search ? or(contains(users.name, search), contains(users.email, search)) : undefined,
      ),
    )
    .orderBy(desc(users.id));
}

export async function changeRole(admin: User, userId: number, roleId: number): Promise<User> {
  const role = ROLES.find((r) => r.id === roleId);
  if (!role) throw fieldError("role_id", "v_invalid");
  // Иначе последний админ мог бы случайно закрыть себе доступ
  if (userId === admin.id) throw new AppError(403, "self_role");
  return db.transaction(async (tx) => {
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
}

export async function requireUser(userId: number): Promise<User> {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user) throw notFound();
  return user;
}

/** Новый пароль сразу завершает все открытые входы человека. */
export async function replacePasswordHash(tx: Tx, userId: number, password_hash: string) {
  await tx.update(users).set({ password_hash }).where(eq(users.id, userId));
  await tx.delete(tokens).where(eq(tokens.user_id, userId));
}

export async function setPassword(userId: number, password: string) {
  const hash = await hashPassword(password);
  await db.transaction((tx) => replacePasswordHash(tx, userId, hash));
}
