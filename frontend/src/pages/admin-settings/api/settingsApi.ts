import { request } from "@/shared/api";

export type Settings = {
  site_name: string;
  site_description: string;
  registration_enabled: boolean;
  require_registration_key: boolean;
  default_user_role: string;
  max_books_per_user: number;
  max_chapters_per_book: number;
};

export const getSettings = () => request<Settings>("/settings");

export const saveSettings = (body: Settings) => request<Settings>("/settings", { method: "PUT", body });
