import type { User } from "../../shared/current-user.js";
import { roleOut, type Locale } from "../../shared/i18n.js";

/** Свой профиль: ответ /me. */
export const profileOut = (user: User, locale: Locale) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  email_verified_at: user.email_verified_at,
  publisher_id: user.publisher_id,
  role: roleOut(user.role, locale),
  created_at: user.created_at,
  updated_at: user.updated_at,
});

/** Пользователь в списке админки. */
export const userOut = (user: User, locale: Locale) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: roleOut(user.role, locale),
  created_at: user.created_at,
});
