import type { Collaborator } from "@/entities/book";
import { request } from "@/shared/api";

export const getCollaborators = (bookId: number) => request<Collaborator[]>(`/books/${bookId}/collaborators`);

export const addCollaborator = (bookId: number, email: string) =>
  request<Collaborator>(`/books/${bookId}/collaborators`, { method: "POST", body: { email } });

export const removeCollaborator = (bookId: number, userId: number) =>
  request(`/books/${bookId}/collaborators/${userId}`, { method: "DELETE" });
