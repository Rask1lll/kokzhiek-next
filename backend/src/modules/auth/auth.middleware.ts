import type { NextFunction, Request, Response } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import { AppError } from "../../shared/errors.js";
import { userByToken } from "./tokens.service.js";

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const token = /^Bearer (\S+)$/.exec(req.headers.authorization ?? "")?.[1];
  const user = token ? await userByToken(token) : null;
  if (!user) throw new AppError(401, "unauthorized");
  req.user = user;
  req.token = token!;
  next();
}

/** Лимит на пару "адрес + email": целый класс за одним школьным IP не должен мешать друг другу. */
export const limitAttempts = (limit: number, windowMs: number, skipSuccessfulRequests = false) =>
  rateLimit({
    limit,
    windowMs,
    skipSuccessfulRequests,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => `${ipKeyGenerator(req.ip ?? "")}|${String(req.body?.email ?? "").trim().toLowerCase()}`,
    handler: (_req, _res, next) => next(new AppError(429, "too_many")),
  });
