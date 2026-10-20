import { eq } from "drizzle-orm";
import { hashPassword, randomToken, verifyPassword } from "../../shared/crypto.js";
import { db } from "../../shared/db/index.js";
import { users } from "../../shared/db/schema.js";
import { AppError, fieldError } from "../../shared/errors.js";
import { activateKey } from "../activation-keys/index.js";
import { getSettings } from "../settings/index.js";
import type { RegisterInput } from "./auth.schemas.js";
import { issueToken } from "./tokens.service.js";

// Чтобы по времени ответа нельзя было понять, есть ли такой email
const dummyHash = hashPassword(randomToken());

/** Проверяет пароль и выдаёт токен. */
export async function login(email: string, password: string) {
  const [user] = await db.select().from(users).where(eq(users.email, email));
  const valid = await verifyPassword(password, user?.password_hash ?? (await dummyHash));
  if (!user || !valid) throw new AppError(401, "bad_credentials");
  return issueToken(user.id);
}

/** Создаёт аккаунт и сразу выдаёт токен. */
export async function register(input: RegisterInput) {
  const settings = await getSettings();
  if (!settings.registration_enabled) throw new AppError(403, "registration_disabled");
  const key = input.activation_key?.toUpperCase();
  if (!key && settings.require_registration_key) throw fieldError("activation_key", "key_required");

  const password_hash = await hashPassword(input.password);
  return db.transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({ name: input.name, email: input.email, password_hash, role: settings.default_user_role })
      .onConflictDoNothing({ target: users.email })
      .returning();
    if (!user) throw fieldError("email", "email_taken");
    if (key) await activateKey(tx, user.id, key);
    return issueToken(user.id, tx);
  });
}
