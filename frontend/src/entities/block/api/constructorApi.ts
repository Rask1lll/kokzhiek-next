import { request } from "@/shared/api";
import type { ConstructorState } from "../model/constructorState";

/** Всё, что нужно странице главы: сама глава, соседние и блоки */
export const getChapterState = (bookId: string, chapterId: string) =>
  request<ConstructorState>(`/books/${bookId}/constructor/chapters/${chapterId}`);
