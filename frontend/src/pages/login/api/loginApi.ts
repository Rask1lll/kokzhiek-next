import { request } from "@/shared/api";

export const login = (email: string, password: string) =>
  request<{ token: string }>("/login", { method: "POST", body: { email, password } });
