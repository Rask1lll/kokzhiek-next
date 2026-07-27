import { and, eq, gt, isNull, or, sql } from "drizzle-orm";
import { Router } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import { z } from "zod";
import { db } from "../db/index.js";
import { activationKeys, passwordResets, tokens, users } from "../db/schema.js";
import { hashPassword, randomCode, randomToken, sha256, verifyPassword } from "../lib/crypto.js";
import { AppError, fieldError, ok, parse } from "../lib/http.js";
import { localeOf, t } from "../lib/i18n.js";
import { email, newPassword } from "../lib/schemas.js";
import { issueToken, requireAuth, userOut } from "../services/auth.js";
import { sendMail } from "../services/mail.js";
import { getSettings } from "../services/settings.js";

const CODE_TTL_SECONDS = 10 * 60;
const MAX_CODE_ATTEMPTS = 5;

/** Лимит на пару "адрес + email": целый класс за одним школьным IP не должен мешать друг другу. */
const limiter = (limit: number, windowMs: number, skipSuccessfulRequests = false) =>
  rateLimit({
    limit,
    windowMs,
    skipSuccessfulRequests,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => `${ipKeyGenerator(req.ip ?? "")}|${String(req.body?.email ?? "").trim().toLowerCase()}`,
    handler: (_req, _res, next) => next(new AppError(429, "too_many")),
  });

const MINUTE = 60_000;
export const authRouter = Router();

// Чтобы по времени ответа нельзя было понять, есть ли такой email
const dummyHash = hashPassword(randomToken());

authRouter.post("/login", limiter(10, 5 * MINUTE, true), async (req, res) => {
  const body = parse(z.object({ email, password: z.string().min(1).max(200) }), req.body);
  const [user] = await db.select().from(users).where(eq(users.email, body.email));
  const valid = await verifyPassword(body.password, user?.password_hash ?? (await dummyHash));
  if (!user || !valid) throw new AppError(401, "bad_credentials");
  // Поля message здесь быть не должно: фронт считает его ошибкой
  ok(res, { token: await issueToken(user.id) });
});

authRouter.post("/register", async (req, res) => {
  const body = parse(
    z
      .object({ name: z.string().trim().min(1).max(255), email, activation_key: z.string().trim().max(100).optional() })
      .and(newPassword),
    req.body,
  );
  const settings = await getSettings();
  if (!settings.registration_enabled) throw new AppError(403, "registration_disabled");
  const key = body.activation_key?.toUpperCase();
  if (!key && settings.require_registration_key) throw fieldError("activation_key", "key_required");

  const password_hash = await hashPassword(body.password);
  const token = await db.transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({ name: body.name, email: body.email, password_hash, role: settings.default_user_role })
      .onConflictDoNothing({ target: users.email })
      .returning();
    if (!user) throw fieldError("email", "email_taken");
    if (key) {
      // Одним UPDATE: два человека не смогут занять один ключ одновременно
      const [used] = await tx
        .update(activationKeys)
        .set({ used_by: user.id, used_at: new Date() })
        .where(
          and(
            eq(activationKeys.key, key),
            isNull(activationKeys.used_at),
            or(isNull(activationKeys.expires_at), gt(activationKeys.expires_at, new Date())),
          ),
        )
        .returning();
      if (!used) throw fieldError("activation_key", "key_invalid");
      await tx.update(users).set({ role: used.role_type, school_id: used.school_id }).where(eq(users.id, user.id));
    }
    return issueToken(user.id, tx);
  });
  ok(res, { token }, 201);
});

authRouter.get("/me", requireAuth, (req, res) => ok(res, userOut(req.user, localeOf(req))));

authRouter.post("/logout", requireAuth, async (req, res) => {
  await db.delete(tokens).where(eq(tokens.hash, sha256(req.token)));
  ok(res);
});

// Ответы /password/*: фронт читает поля из корня, а не из data

authRouter.post("/password/send-code", limiter(5, 10 * MINUTE), async (req, res) => {
  const body = parse(z.object({ email }), req.body);
  const locale = localeOf(req);
  const [user] = await db.select().from(users).where(eq(users.email, body.email));
  if (user) {
    const code = randomCode();
    const row = {
      code_hash: sha256(code),
      attempts: 0,
      token_hash: null,
      expires_at: new Date(Date.now() + CODE_TTL_SECONDS * 1000),
    };
    await db
      .insert(passwordResets)
      .values({ user_id: user.id, ...row })
      .onConflictDoUpdate({ target: passwordResets.user_id, set: row });
    // Не ждём отправку: ответ одинаков по времени для существующих и чужих email
    void sendMail(user.email, t(locale, "mail_subject"), t(locale, "mail_text", { code })).catch((err) =>
      console.error("Письмо не отправлено:", err.message),
    );
  }
  res.json({ success: true, message: t(locale, "code_sent"), expires_in: CODE_TTL_SECONDS });
});

authRouter.post("/password/verify-code", async (req, res) => {
  const body = parse(z.object({ email, code: z.string().trim().length(6, "code_invalid") }), req.body);
  // Счётчик увеличивается до сравнения, поэтому параллельным перебором его не обойти
  const [reset] = await db
    .update(passwordResets)
    .set({ attempts: sql`${passwordResets.attempts} + 1` })
    .where(
      and(
        eq(passwordResets.user_id, sql`(select id from users where email = ${body.email})`),
        gt(passwordResets.expires_at, new Date()),
        isNull(passwordResets.token_hash),
      ),
    )
    .returning();
  if (!reset || reset.attempts > MAX_CODE_ATTEMPTS || reset.code_hash !== sha256(body.code)) {
    throw fieldError("code", "code_invalid");
  }
  const token = randomToken();
  await db
    .update(passwordResets)
    .set({ token_hash: sha256(token), expires_at: new Date(Date.now() + CODE_TTL_SECONDS * 1000) })
    .where(eq(passwordResets.user_id, reset.user_id));
  res.json({ success: true, message: t(localeOf(req), "code_ok"), token, expires_in: CODE_TTL_SECONDS });
});

authRouter.post("/password/reset", async (req, res) => {
  const body = parse(z.object({ email, token: z.string().min(1).max(200) }).and(newPassword), req.body);
  const password_hash = await hashPassword(body.password);
  await db.transaction(async (tx) => {
    const [reset] = await tx
      .delete(passwordResets)
      .where(
        and(
          eq(passwordResets.user_id, sql`(select id from users where email = ${body.email})`),
          eq(passwordResets.token_hash, sha256(body.token)),
          gt(passwordResets.expires_at, new Date()),
        ),
      )
      .returning();
    if (!reset) throw fieldError("token", "reset_link_invalid");
    await tx.update(users).set({ password_hash }).where(eq(users.id, reset.user_id));
    await tx.delete(tokens).where(eq(tokens.user_id, reset.user_id));
  });
  res.json({ success: true, message: t(localeOf(req), "password_changed") });
});
