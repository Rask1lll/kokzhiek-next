import { useChaptersStore } from "./chaptersStore";
import * as api from "../api/chaptersApi";

export function useChapters(bookId: string) {
  const store = useChaptersStore();
  const { sections, setSections } = store;

  async function createChapter(title: string, sectionId?: number | null) {
    if (!bookId || !title.trim()) return false;
    const result = await api.createChapter(bookId, title, sectionId);
    if (!result.success) return false;

    const { id, order, section_id } = result.data;
    const chapter = { id, title: result.data.title, order, section_id };
    if (section_id) {
      setSections(sections.map((s) => (s.id === section_id ? { ...s, chapters: [...s.chapters, chapter] } : s)));
    } else {
      store.addChapter(chapter);
    }
    return true;
  }

  async function updateChapter(chapterId: string, title: string) {
    const result = await api.updateChapter(chapterId, { title: title.trim() });
    if (result.success) store.updateChapter(Number(chapterId), { title: result.data.title });
    return result.success;
  }

  async function deleteChapter(chapterId: string) {
    const { success } = await api.deleteChapter(chapterId);
    if (success) {
      const id = Number(chapterId);
      store.removeChapter(id);
      setSections(sections.map((s) => ({ ...s, chapters: s.chapters.filter((ch) => ch.id !== id) })));
    }
    return success;
  }

  return { createChapter, updateChapter, deleteChapter };
}
