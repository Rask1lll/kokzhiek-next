"use client";

import { create } from "zustand";
import { useAlertStore } from "@/app/store/alertStore";

type ConfirmStore = {
  message: string | null;
  answer: (yes: boolean) => void;
};

export const useConfirmStore = create<ConfirmStore>(() => ({ message: null, answer: () => {} }));

/** Замена window.confirm для удаления: `if (!(await confirmDelete(text))) return;` */
export const confirmDelete = (message: string) =>
  new Promise<boolean>((resolve) => {
    useConfirmStore.getState().answer(false);
    useConfirmStore.setState({
      message,
      answer: (yes) => {
        useConfirmStore.setState({ message: null, answer: () => {} });
        resolve(yes);
      },
    });
  });

/** Замена window.alert для ошибок */
export const showError = (message: string) => useAlertStore.getState().showAlert(message, "error", 6000);
