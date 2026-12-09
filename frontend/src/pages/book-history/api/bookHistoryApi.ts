import { request } from "@/shared/api";

export type HistoryEvent = {
  id: string;
  session_id?: string;
  created_at: string;
  user_id?: number;
  user_name?: string;
  user_email?: string;
  event_type?: string;
  description?: string;
};

export const getHistoryEvents = (bookId: string | number) => request<HistoryEvent[]>(`/books/${bookId}/history/events`);

/** Возвращает книгу к состоянию на момент события */
export const restoreBook = (bookId: string | number, eventId: string) =>
  request(`/books/${bookId}/history/restore`, { method: "POST", body: { event_id: eventId } });
