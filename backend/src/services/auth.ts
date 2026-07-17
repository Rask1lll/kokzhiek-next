import { and, eq, gt, lt } from "drizzle-orm";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import { db, type Conn } from "../db/index.js";
import { tokens, users } from "../db/schema.js";
import type { RoleAlias } from "../lib/constants.js";
import { randomToken, sha256 } from "../lib/crypto.js";
import { AppError, forbidden } from "../lib/http.js";
import { roleOut, type Locale } from "../lib/i18n.js";

export type User = typeof users.$inferSelect;

declare global {
  namespace Express {
    interface Request {
      user: User;
      token: string;
    }
  }
}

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

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const token = /^Bearer (\S+)$/.exec(req.headers.authorization ?? "")?.[1];
  const user = token ? await userByToken(token) : null;
  if (!user) throw new AppError(401, "unauthorized");
  req.user = user;
  req.token = token!;
  next();
}

export const requireRole =
  (...roles: RoleAlias[]): RequestHandler =>
  (req, _res, next) => {
    if (!roles.includes(req.user.role as RoleAlias)) throw forbidden();
    next();
  };

export const userOut = (user: User, locale: Locale) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  email_verified_at: user.email_verified_at,
  publisher_id: user.publisher_id,
  role: roleOut(user.role, locale),
  created_at: user.created_at,
  updated_at: user.updated_at,
});
