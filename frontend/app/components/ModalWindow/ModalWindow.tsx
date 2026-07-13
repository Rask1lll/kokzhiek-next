"use client";

import { Backdrop } from "@/app/components/ui/Dialog";
import { useModalWindowStore } from "@/app/store/modalWindowStore";

export default function ModalWindow() {
  const { content, removeContent } = useModalWindowStore();
  if (!content) return null;
  return <Backdrop onClose={removeContent}>{content}</Backdrop>;
}
