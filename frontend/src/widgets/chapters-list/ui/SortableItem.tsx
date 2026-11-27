"use client";

import type { ReactNode } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

type SortableItemProps = {
  id: string;
  disabled: boolean;
  /** Получает свойства для ручки, за которую тянут; undefined, если перетаскивать нельзя */
  children: (dragHandleProps?: Record<string, unknown>) => ReactNode;
};

export function SortableItem({ id, disabled, children }: SortableItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, disabled });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.3 : 1 }}
    >
      {children(disabled ? undefined : { ...attributes, ...listeners })}
    </div>
  );
}

/** Невидимая цель нулевой высоты рядом с разделом */
export function SortableGhost({ id }: { id: string }) {
  const { setNodeRef, attributes, listeners } = useSortable({ id, disabled: true });
  return <div ref={setNodeRef} {...attributes} {...listeners} className="h-0" />;
}
