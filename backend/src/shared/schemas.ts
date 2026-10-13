import { z } from "zod";

export const title = z.string().trim().min(1).max(255);
export const email = z.string().trim().toLowerCase().pipe(z.email());
export const json = z.record(z.string(), z.unknown());
export const id = z.number().int().positive().max(2_147_483_647);
export const position = z.number().int().min(0).max(100_000);
/** Элементы для ручек вида PUT .../order */
export const orderList = z.array(z.object({ id, order: position })).max(5000);
export type OrderList = z.output<typeof orderList>;

export const newPassword = z
  .object({
    password: z.string().min(8, "v_password_short").max(200),
    password_confirmation: z.string(),
  })
  .refine((v) => v.password === v.password_confirmation, {
    path: ["password_confirmation"],
    message: "v_password_mismatch",
  });

/** Поле запроса: пустая строка в query значит "фильтр не задан" */
export const optionalQuery = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === "" ? undefined : v), schema.optional());
