import { and, desc, eq, gt, isNotNull, isNull, lte, or } from "drizzle-orm";
import { randomKey } from "../../shared/crypto.js";
import type { User } from "../../shared/current-user.js";
import { db, type Tx } from "../../shared/db/index.js";
import { activationKeys, users } from "../../shared/db/schema.js";
import { AppError, fieldError, notFound } from "../../shared/errors.js";
import type { KeyInput, KeysQuery } from "./activation-keys.schemas.js";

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

const active = () =>
  and(isNull(activationKeys.used_at), or(isNull(activationKeys.expires_at), gt(activationKeys.expires_at, new Date())));

export async function listKeys(schoolId: number, query: KeysQuery) {
  const byStatus = {
    active: active(),
    used: isNotNull(activationKeys.used_at),
    expired: and(isNull(activationKeys.used_at), lte(activationKeys.expires_at, new Date())),
  };
  const rows = await db
    .select({ key: activationKeys, user: users })
    .from(activationKeys)
    .leftJoin(users, eq(users.id, activationKeys.used_by))
    .where(
      and(
        eq(activationKeys.school_id, schoolId),
        query.role_type && eq(activationKeys.role_type, query.role_type),
        query.status && byStatus[query.status],
      ),
    )
    .orderBy(desc(activationKeys.id));
  return rows.map((r) => keyOut(r.key, r.user));
}

export async function createKey(schoolId: number, input: KeyInput) {
  const [key] = await db
    .insert(activationKeys)
    .values({ key: randomKey(), school_id: schoolId, ...input })
    .returning();
  return keyOut(key!, null);
}

export async function deleteKey(schoolId: number, keyId: number) {
  const mine = and(eq(activationKeys.id, keyId), eq(activationKeys.school_id, schoolId));
  const [deleted] = await db.delete(activationKeys).where(and(mine, isNull(activationKeys.used_at))).returning();
  if (deleted) return;
  const [exists] = await db.select().from(activationKeys).where(mine);
  throw exists ? new AppError(400, "key_used") : notFound();
}

/** Занимает ключ и переводит нового человека в школу. Одним UPDATE: двое не смогут занять один ключ. */
export async function activateKey(tx: Tx, userId: number, key: string) {
  const [used] = await tx
    .update(activationKeys)
    .set({ used_by: userId, used_at: new Date() })
    .where(and(eq(activationKeys.key, key), active()))
    .returning();
  if (!used) throw fieldError("activation_key", "key_invalid");
  await tx.update(users).set({ role: used.role_type, school_id: used.school_id }).where(eq(users.id, userId));
}
