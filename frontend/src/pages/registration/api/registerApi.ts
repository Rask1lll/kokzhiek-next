import { request } from "@/shared/api";

export type RegisterPayload = {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  activation_key?: string;
};

export const register = (body: RegisterPayload) => request<{ token: string }>("/register", { method: "POST", body });
