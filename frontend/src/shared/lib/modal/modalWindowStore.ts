import { create } from "zustand";
import type { ModalWindowType } from "./modalWindow";

export const useModalWindowStore = create<ModalWindowType>((set) => ({
  content: null,
  addContent: (newContent) => set({ content: newContent }),
  removeContent: () => set({ content: null }),
}));
