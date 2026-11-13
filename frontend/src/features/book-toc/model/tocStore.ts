"use client";

import { create } from "zustand";

type TocStore = {
  /** Колонка слева на широком экране */
  isOpen: boolean;
  /** Окно с оглавлением на телефоне и планшете */
  isDrawerOpen: boolean;
  setOpen: (open: boolean) => void;
  setDrawer: (open: boolean) => void;
};

export const useTocStore = create<TocStore>((set) => ({
  isOpen: true,
  isDrawerOpen: false,
  setOpen: (isOpen) => set({ isOpen }),
  setDrawer: (isDrawerOpen) => set({ isDrawerOpen }),
}));
