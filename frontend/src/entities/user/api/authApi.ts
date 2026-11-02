import { request } from "@/shared/api";
import type { UserData } from "../model/types";

export const getMe = () => request<UserData>("/me");

export const logout = () => request("/logout", { method: "POST" });
