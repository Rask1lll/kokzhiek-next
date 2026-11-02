import { useCallback } from "react";
import { useTranslations } from "next-intl";
import type { ApiResult } from "@/shared/api";
import { confirmDelete } from "@/shared/lib/dialogs";
import { useBooksStore } from "./booksStore";
import type { Book, CreateBookPayload, UpdateBookPayload } from "./types";
import * as api from "../api/booksApi";

// Ответ на старый запрос не должен затереть новый
let lastRequest = 0;

export function useBooks() {
  const t = useTranslations("book");
  const { addBook, updateBook, setBooks, setIsLoading, isLoading } = useBooksStore();

  const getBooks = useCallback(
    async (params?: api.GetBooksParams) => {
      const request = ++lastRequest;
      setIsLoading(true);
      const result = await api.getBooks(params);
      if (request !== lastRequest) return;
      if (result.success) setBooks(result.data);
      setIsLoading(false);
    },
    [setIsLoading, setBooks]
  );

  const createBook = async (payload: CreateBookPayload) => {
    setIsLoading(true);
    const result = await api.createBook(payload);
    if (result.success) {
      await api.updateBook(result.data.id, { settings: payload.settings });
      addBook(result.data);
    }
    setIsLoading(false);
    return result;
  };

  const deleteBook = async (bookId: number, bookTitle: string) => {
    const confirmed = await confirmDelete(t("deleteConfirm", { title: bookTitle }));
    if (!confirmed) return false;

    await api.deleteBook(bookId);
    await getBooks();
    return true;
  };

  /** Кладёт свежую книгу из ответа в список */
  const saved = (bookId: number, result: ApiResult<Book>) => {
    if (result.success) updateBook(bookId, result.data);
    return result;
  };

  const editBook = async (bookId: number, payload: UpdateBookPayload) => saved(bookId, await api.updateBook(bookId, payload));

  const uploadCover = async (bookId: number, file: File) => saved(bookId, await api.uploadBookCover(bookId, file));

  const deleteCover = async (bookId: number) => saved(bookId, await api.deleteBookCover(bookId));

  const duplicateBook = async (bookId: number) => {
    setIsLoading(true);
    const result = await api.duplicateBook(bookId);
    setIsLoading(false);
    return result;
  };

  return { createBook, deleteBook, deleteCover, duplicateBook, editBook, getBooks, isLoading, uploadCover };
}
