import { z } from "zod";
import { BOOK_STATUSES } from "../../shared/constants.js";
import { id, optionalQuery, title } from "../../shared/schemas.js";

const language = z.string().trim().min(2).max(10);
const description = z.string().trim().max(5000);
const isbn = z.string().trim().max(50);

export const booksQuery = z.object({
  search: optionalQuery(z.string().trim().max(255)),
  grade_id: optionalQuery(z.coerce.number().int()),
  subject_id: optionalQuery(z.coerce.number().int()),
  status: optionalQuery(z.enum(BOOK_STATUSES)),
  sort_by: optionalQuery(z.enum(["recent", "title"])),
  sort_order: optionalQuery(z.enum(["asc", "desc"])),
});
export type BooksQuery = z.output<typeof booksQuery>;

/** Поля приходят из multipart, то есть строками. */
export const bookInput = z.object({
  title,
  description: description.optional(),
  language: language.default("kk"),
  grade_id: optionalQuery(z.coerce.number().int().min(1).max(12)),
  subject_id: optionalQuery(z.coerce.number().int().positive()),
  isbn: isbn.optional(),
});
export type BookInput = z.output<typeof bookInput>;

export const bookPatch = z.object({
  title: title.optional(),
  description: description.nullish(),
  cover_image_url: z.string().max(2000).nullish(),
  language: language.optional(),
  subject_id: id.nullish(),
  grade_id: z.number().int().min(1).max(12).nullish(),
  isbn: isbn.nullish(),
  year: z.number().int().min(1000).max(3000).nullish(),
  edition: z.string().trim().max(255).nullish(),
  settings: z
    .object({
      author: z.string().trim().max(255).optional(),
      difficulty: z.union([z.string().max(50), z.number()]).optional(),
    })
    .optional(),
});
export type BookPatch = z.output<typeof bookPatch>;

export const statusInput = z.object({
  status: z.enum(BOOK_STATUSES),
  reason: z.string().trim().max(2000).optional(),
});
export type StatusInput = z.output<typeof statusInput>;

export const copyInput = z.object({ title: title.optional() });
