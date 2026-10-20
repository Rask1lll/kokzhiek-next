import { z } from "zod";
import { email, newPassword } from "../../shared/schemas.js";

export const loginInput = z.object({ email, password: z.string().min(1).max(200) });

export const registerInput = z
  .object({ name: z.string().trim().min(1).max(255), email, activation_key: z.string().trim().max(100).optional() })
  .and(newPassword);
export type RegisterInput = z.output<typeof registerInput>;

export const sendCodeInput = z.object({ email });
export const verifyCodeInput = z.object({ email, code: z.string().trim().length(6, "code_invalid") });
export const resetPasswordInput = z.object({ email, token: z.string().min(1).max(200) }).and(newPassword);
