import { z } from "zod";

export const settingsInput = z.object({
  site_name: z.string().trim().min(1).max(255),
  site_description: z.string().trim().max(2000),
  registration_enabled: z.boolean(),
  require_registration_key: z.boolean(),
  default_user_role: z.enum(["student", "teacher"]),
  max_books_per_user: z.number().int().min(1).max(100_000),
  max_chapters_per_book: z.number().int().min(1).max(100_000),
});
