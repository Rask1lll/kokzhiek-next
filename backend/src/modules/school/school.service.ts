import { and, asc, eq, inArray } from "drizzle-orm";
import { schoolOf, type User } from "../../shared/current-user.js";
import { db } from "../../shared/db/index.js";
import { users } from "../../shared/db/schema.js";
import { notFound } from "../../shared/errors.js";
import { roleOut, type Locale } from "../../shared/i18n.js";
import type { MembersQuery } from "./school.schemas.js";

const MEMBER_ROLES = ["teacher", "student"];

export async function listMembers(viewer: User, { role }: MembersQuery, locale: Locale) {
  // Учитель видит только учеников
  const visible = viewer.role === "teacher" ? ["student"] : MEMBER_ROLES;
  const roles = role ? visible.filter((r) => r === role) : visible;
  const rows = await db
    .select()
    .from(users)
    .where(and(eq(users.school_id, schoolOf(viewer)), inArray(users.role, roles)))
    .orderBy(asc(users.name), asc(users.id));
  return rows.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: roleOut(u.role, locale),
    created_at: u.created_at,
    updated_at: u.updated_at,
  }));
}

export async function requireMember(schoolId: number, userId: number): Promise<User> {
  const [member] = await db
    .select()
    .from(users)
    .where(and(eq(users.id, userId), eq(users.school_id, schoolId), inArray(users.role, MEMBER_ROLES)));
  if (!member) throw notFound();
  return member;
}
