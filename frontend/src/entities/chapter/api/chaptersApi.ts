import { request } from "@/shared/api";
import type { Chapter } from "../model/types";

type Id = number | string;
type OrderItem = { id: number; order: number };

/** Разделы и главы без раздела идут одним списком, главы раздела вложены в него */
export type ContentOrderItem = ({ type: "section"; chapters?: OrderItem[] } & OrderItem) | ({ type: "chapter" } & OrderItem);

export const createChapter = (bookId: Id, title: string, sectionId?: number | null) =>
  request<Chapter>(`/books/${bookId}/chapters`, {
    method: "POST",
    body: { title: title.trim(), ...(sectionId && { section_id: sectionId }) },
  });

export const updateChapter = (chapterId: Id, changes: { title?: string; section_id?: number | null }) =>
  request<Chapter>(`/chapters/${chapterId}`, { method: "PUT", body: changes });

export const deleteChapter = (chapterId: Id) => request(`/chapters/${chapterId}`, { method: "DELETE" });

export const reorderContent = (bookId: Id, order: ContentOrderItem[]) =>
  request(`/books/${bookId}/content/order`, { method: "PUT", body: order });
