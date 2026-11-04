import { request } from "@/shared/api";
import type { GlossaryWord } from "../model/types";

type Id = number | string;
type WordFields = Pick<GlossaryWord, "word" | "translation" | "language">;

export const getBookGlossary = (bookId: Id) => request<GlossaryWord[]>(`/books/${bookId}/glossary`);

export const createGlossaryWord = (bookId: Id, body: WordFields) =>
  request<GlossaryWord>(`/books/${bookId}/glossary`, { method: "POST", body });

export const updateGlossaryWord = (bookId: Id, wordId: string, body: Partial<WordFields>) =>
  request<GlossaryWord>(`/books/${bookId}/glossary/${wordId}`, { method: "PUT", body });

export const deleteGlossaryWord = (bookId: Id, wordId: string) =>
  request(`/books/${bookId}/glossary/${wordId}`, { method: "DELETE" });
