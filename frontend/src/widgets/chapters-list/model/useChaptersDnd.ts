"use client";

import { useRef, useState } from "react";
import {
  closestCenter,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { reorderContent, updateChapter, useChaptersStore } from "@/entities/chapter";
import { type BookContent, chapterIdOf, contentOrder, moveChapter, reorder, sectionIdOfChapter, sectionIdUnder } from "../lib/content";

// Сначала ближайшая карточка. Пустой раздел карточек внутри не имеет, его ловим по курсору
const collisionDetection: CollisionDetection = (args) => {
  const cards = closestCenter(args).filter((c) => !String(c.id).startsWith("section-drop-"));
  return cards.length > 0 ? cards : pointerWithin(args);
};

/** Перетаскивание разделов и глав: порядок виден сразу, на сервер уходит при отпускании */
export function useChaptersDnd(bookId: string) {
  const [activeId, setActiveId] = useState<string | null>(null);
  // Куда глава переехала за это перетаскивание, null значит "вне разделов"
  const movedTo = useRef<{ chapterId: number; sectionId: number | null } | null>(null);
  // Где был курсор при последнем переезде. После переезда список сдвигается, и под неподвижным
  // курсором оказывается уже другой раздел: без этой проверки глава прыгала бы туда-обратно без конца
  const movedAt = useRef<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Берём из хранилища напрямую: за одно перетаскивание оно меняется чаще, чем рисуется экран
  const current = (): BookContent => useChaptersStore.getState();

  const save = async () => {
    const moved = movedTo.current;
    movedTo.current = null;
    // Раздел сохраняем первым: порядок отправляется уже с главой на новом месте
    if (moved) await updateChapter(moved.chapterId, { section_id: moved.sectionId });
    reorderContent(bookId, contentOrder(current()));
  };

  const onDragStart = ({ active }: DragStartEvent) => {
    setActiveId(String(active.id));
    movedTo.current = null;
    movedAt.current = null;
  };

  const onDragOver = ({ active, over, delta }: DragOverEvent) => {
    const chapterId = chapterIdOf(String(active.id));
    const position = `${delta.x}:${delta.y}`;
    if (!over || chapterId === null || movedAt.current === position) return;

    const content = current();
    const from = sectionIdOfChapter(content, chapterId);
    const to = sectionIdUnder(content, String(over.id));
    if (from === undefined || to === undefined || from === to) return;

    const next = moveChapter(content, chapterId, to, String(over.id));
    if (!next) return;
    useChaptersStore.setState(next);
    movedTo.current = { chapterId, sectionId: to };
    movedAt.current = position;
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null);
    const next = over && active.id !== over.id ? reorder(current(), String(active.id), String(over.id)) : null;
    if (next) useChaptersStore.setState(next);
    if (next || movedTo.current) save();
  };

  const onDragCancel = () => {
    setActiveId(null);
    movedTo.current = null;
  };

  return { activeId, contextProps: { sensors, collisionDetection, onDragStart, onDragOver, onDragEnd, onDragCancel } };
}
