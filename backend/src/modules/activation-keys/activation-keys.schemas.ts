import { z } from "zod";
import { optionalQuery } from "../../shared/schemas.js";

const roleType = z.enum(["student", "teacher"]);

export const keysQuery = z.object({
  role_type: optionalQuery(roleType),
  status: optionalQuery(z.enum(["active", "used", "expired"])),
});
export type KeysQuery = z.output<typeof keysQuery>;

/** Дата без времени ("2027-01-31") - ключ действует до конца этого дня. */
const expiresAt = z
  .string()
  .trim()
  .transform((v) => new Date(/^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v}T23:59:59.999Z` : v))
  .refine((d) => !Number.isNaN(d.getTime()), "v_invalid")
  .refine((d) => Number.isNaN(d.getTime()) || d > new Date(), "v_date_past");

export const keyInput = z.object({
  role_type: roleType,
  expires_at: z.preprocess((v) => v || undefined, expiresAt.optional()),
});
export type KeyInput = z.output<typeof keyInput>;
