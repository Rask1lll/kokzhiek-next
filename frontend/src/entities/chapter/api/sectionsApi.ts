import { request } from "@/shared/api";
import type { Section } from "../model/types";

type Id = number | string;

export const createSection = (bookId: Id, title: string) =>
  request<Section>(`/books/${bookId}/sections`, { method: "POST", body: { title: title.trim() } });

export const updateSection = (sectionId: Id, title: string) =>
  request<Section>(`/sections/${sectionId}`, { method: "PUT", body: { title: title.trim() } });

export const deleteSection = (sectionId: Id) => request(`/sections/${sectionId}`, { method: "DELETE" });
