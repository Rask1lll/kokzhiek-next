import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { hashPassword, randomCode, randomToken, sha256 } from "../../shared/crypto.js";
import { db } from "../../shared/db/index.js";
import { passwordResets, users } from "../../shared/db/schema.js";
import { fieldError } from "../../shared/errors.js";
import { t, type Locale } from "../../shared/i18n.js";
import { sendMail } from "../../shared/mail.js";
import { replacePasswordHash } from "../users/index.js";

export const CODE_TTL_SECONDS = 10 * 60;
const MAX_CODE_ATTEMPTS = 5;

const expiresAt = () => new Date(Date.now() + CODE_TTL_SECONDS * 1000);
const ofEmail = (email: string) => eq(passwordResets.user_id, sql`(select id from users where email = ${email})`);

/** Шаг 1: письмо с кодом. Если такого email нет, наружу это не видно. */
export async function sendResetCode(email: string, locale: Locale) {
  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (!user) return;
  const code = randomCode();
  const row = { code_hash: sha256(code), attempts: 0, token_hash: null, expires_at: expiresAt() };
  await db
    .insert(passwordResets)
    .values({ user_id: user.id, ...row })
    .onConflictDoUpdate({ target: passwordResets.user_id, set: row });
  // Не ждём отправку: ответ одинаков по времени для существующих и чужих email
  void sendMail(user.email, t(locale, "mail_subject"), t(locale, "mail_text", { code })).catch((err) =>
    console.error("Письмо не отправлено:", err.message),
  );
}

/** Шаг 2: код меняется на одноразовый токен. */
export async function verifyResetCode(email: string, code: string) {
  // Счётчик увеличивается до сравнения, поэтому параллельным перебором его не обойти
  const [reset] = await db
    .update(passwordResets)
    .set({ attempts: sql`${passwordResets.attempts} + 1` })
    .where(and(ofEmail(email), gt(passwordResets.expires_at, new Date()), isNull(passwordResets.token_hash)))
    .returning();
  if (!reset || reset.attempts > MAX_CODE_ATTEMPTS || reset.code_hash !== sha256(code)) {
    throw fieldError("code", "code_invalid");
  }
  const token = randomToken();
  await db
    .update(passwordResets)
    .set({ token_hash: sha256(token), expires_at: expiresAt() })
    .where(eq(passwordResets.user_id, reset.user_id));
  return token;
}

/** Шаг 3: новый пароль по токену. */
export async function resetPassword(email: string, token: string, password: string) {
  const hash = await hashPassword(password);
  await db.transaction(async (tx) => {
    const [reset] = await tx
      .delete(passwordResets)
      .where(
        and(ofEmail(email), eq(passwordResets.token_hash, sha256(token)), gt(passwordResets.expires_at, new Date())),
      )
      .returning();
    if (!reset) throw fieldError("token", "reset_link_invalid");
    await replacePasswordHash(tx, reset.user_id, hash);
  });
}
