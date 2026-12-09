"use client";

import { useState } from "react";
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { BlockLayout } from "@/widgets/chapter-content";
import type { Block } from "@/entities/block";

function SortableBlock({ block, isEditMode }: { block: Block; isEditMode: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: block.id,
    disabled: !isEditMode,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
    zIndex: isDragging ? 1000 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group flex w-full cursor-default bg-white ${isDragging ? "rounded-2xl shadow-float ring-2 ring-blue-700" : ""}`}
    >
      <BlockLayout block={block} dragHandleProps={isEditMode ? { ...attributes, ...listeners } : undefined} />
    </div>
  );
}

type BlocksListProps = {
  blocks: Block[];
  isEditMode: boolean;
  onSwap: (firstId: number, secondId: number) => void;
};

/** Блоки главы. В редакторе их можно перетаскивать */
export function BlocksList({ blocks, isEditMode, onSwap }: BlocksListProps) {
  const [activeId, setActiveId] = useState<number | null>(null);
  const activeBlock = blocks.find((b) => b.id === activeId);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null);
    if (over && active.id !== over.id) onSwap(Number(active.id), Number(over.id));
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={({ active }) => setActiveId(Number(active.id))}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
        <div className={isEditMode ? "space-y-3" : "space-y-6"}>
          {blocks.map((block) => (
            <SortableBlock key={block.id} block={block} isEditMode={isEditMode} />
          ))}
        </div>
      </SortableContext>

      <DragOverlay adjustScale={false} dropAnimation={{ duration: 300, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }}>
        {activeBlock && (
          <div className="flex w-full rounded-2xl bg-white opacity-90 shadow-float ring-2 ring-blue-700">
            <BlockLayout block={activeBlock} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
