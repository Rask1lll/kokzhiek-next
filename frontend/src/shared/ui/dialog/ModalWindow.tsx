"use client";

import { useModalWindowStore } from "@/shared/lib/modal";
import { Backdrop } from "./Dialog";

export function ModalWindow() {
  const { content, removeContent } = useModalWindowStore();
  if (!content) return null;
  return <Backdrop onClose={removeContent}>{content}</Backdrop>;
}
