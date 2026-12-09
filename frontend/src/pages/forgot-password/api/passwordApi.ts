import { request } from "@/shared/api";

export const sendResetCode = (email: string) =>
  request<{ expires_in: number }>("/password/send-code", { method: "POST", body: { email } });

export const verifyResetCode = (email: string, code: string) =>
  request<{ token: string; expires_in: number }>("/password/verify-code", { method: "POST", body: { email, code } });

export const resetPassword = (body: { email: string; token: string; password: string; password_confirmation: string }) =>
  request("/password/reset", { method: "POST", body });
