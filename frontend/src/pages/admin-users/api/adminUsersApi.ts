import { request } from "@/shared/api";

export type Role = {
  id: number;
  alias: string;
  name: string;
};

export type AdminUser = {
  id: number;
  name: string;
  email: string;
  role: Role;
  created_at: string;
};

export type GetAdminUsersParams = {
  search?: string;
  role_id?: number;
};

export const getAdminUsers = (query?: GetAdminUsersParams) => request<AdminUser[]>("/admin/users", { query });

export const getAdminRoles = () => request<Role[]>("/admin/roles");

export const updateUserRole = (userId: number, roleId: number) =>
  request<AdminUser>(`/admin/users/${userId}/role`, { method: "PATCH", body: { role_id: roleId } });

export const resetUserPassword = (userId: number, body: { password: string; password_confirmation: string }) =>
  request(`/admin/users/${userId}/reset-password`, { method: "POST", body });
