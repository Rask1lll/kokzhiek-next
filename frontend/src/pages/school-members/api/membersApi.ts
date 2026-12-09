import { request } from "@/shared/api";
import type { GetMembersParams, Member } from "../model/types";

export const getSchoolMembers = (query?: GetMembersParams) => request<Member[]>("/school/members", { query });

export const resetMemberPassword = (userId: number, body: { password: string; password_confirmation: string }) =>
  request(`/school/members/${userId}/reset-password`, { method: "POST", body });
