import { request, toFormData } from "@/shared/api";
import type { Book, BookStatus, CreateBookPayload, UpdateBookPayload } from "../model/types";

export type GetBooksParams = {
  search?: string;
  grade_id?: number;
  subject_id?: number;
  status?: BookStatus;
  sort_by?: "recent" | "title";
  sort_order?: "asc" | "desc";
};

export type UpdateBookStatusPayload = {
  status: BookStatus;
  reason?: string;
};

export const getBooks = (query?: GetBooksParams) => request<Book[]>("/books", { query });

export const getBook = (id: number) => request<Book>(`/books/${id}`);

/** settings при создании сервер не принимает, их сохраняют следом через updateBook */
export const createBook = ({ title, description, language, grade_id, subject_id, isbn, cover }: CreateBookPayload) =>
  request<Book>("/books", {
    method: "POST",
    body: toFormData({ title, description, language, grade_id, subject_id, isbn, cover }),
  });

export const updateBook = (id: number, body: UpdateBookPayload) => request<Book>(`/books/${id}`, { method: "PUT", body });

export const deleteBook = (id: number) => request(`/books/${id}`, { method: "DELETE" });

export const uploadBookCover = (id: number, cover: File) =>
  request<Book>(`/books/${id}/cover`, { method: "POST", body: toFormData({ cover }) });

export const deleteBookCover = (id: number) => request<Book>(`/books/${id}/cover`, { method: "DELETE" });

export const updateBookStatus = (id: number, body: UpdateBookStatusPayload) =>
  request<Book>(`/books/${id}/status`, { method: "PATCH", body });

export const duplicateBook = (id: number) => request<Book>(`/books/${id}/duplicate`, { method: "POST", body: {} });
