import { and, eq, gt, lt } from "drizzle-orm";
import { randomToken, sha256 } from "../../shared/crypto.js";
import type { User } from "../../shared/current-user.js";
import { db, type Conn } from "../../shared/db/index.js";
import { tokens, users } from "../../shared/db/schema.js";

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export async function issueToken(userId: number, conn: Conn = db) {
  const token = randomToken();
  await conn.delete(tokens).where(and(eq(tokens.user_id, userId), lt(tokens.expires_at, new Date())));
  await conn
    .insert(tokens)
    .values({ hash: sha256(token), user_id: userId, expires_at: new Date(Date.now() + TOKEN_TTL_MS) });
  return token;
}

export async function userByToken(token: string): Promise<User | null> {
  const [row] = await db
    .select({ user: users })
    .from(tokens)
    .innerJoin(users, eq(users.id, tokens.user_id))
    .where(and(eq(tokens.hash, sha256(token)), gt(tokens.expires_at, new Date())));
  return row?.user ?? null;
}

export async function revokeToken(token: string) {
  await db.delete(tokens).where(eq(tokens.hash, sha256(token)));
}
