import { useChaptersStore } from "./chaptersStore";
import * as api from "../api/sectionsApi";

export function useSections(bookId: string) {
  const store = useChaptersStore();

  async function createSection(title: string) {
    const result = await api.createSection(bookId, title);
    if (result.success) store.addSection({ ...result.data, chapters: result.data.chapters ?? [] });
    return result.success;
  }

  async function updateSection(sectionId: string, title: string) {
    const result = await api.updateSection(sectionId, title);
    if (result.success) store.updateSection(Number(sectionId), { title: result.data.title });
    return result.success;
  }

  async function deleteSection(sectionId: string) {
    const { success } = await api.deleteSection(sectionId);
    if (success) store.removeSection(Number(sectionId));
    return success;
  }

  return { createSection, updateSection, deleteSection };
}
