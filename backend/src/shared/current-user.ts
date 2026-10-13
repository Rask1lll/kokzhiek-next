import type { RequestHandler } from "express";
import type { RoleAlias } from "./constants.js";
import type { users } from "./db/schema.js";
import { AppError, forbidden } from "./errors.js";

export type User = typeof users.$inferSelect;

declare global {
  namespace Express {
    interface Request {
      /** Кто делает запрос. Заполняет requireAuth из модуля auth. */
      user: User;
      token: string;
    }
  }
}

export const requireRole =
  (...roles: RoleAlias[]): RequestHandler =>
  (req, _res, next) => {
    if (!roles.includes(req.user.role as RoleAlias)) throw forbidden();
    next();
  };

/** Школа, к которой привязан человек. */
export function schoolOf(user: User): number {
  if (!user.school_id) throw new AppError(403, "no_school");
  return user.school_id;
}
