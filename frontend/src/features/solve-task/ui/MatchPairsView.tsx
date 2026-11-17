"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toPairs } from "@/entities/question";
import { shuffle } from "../lib/shuffle";
import { type Connection, useConnectionLines } from "../model/useConnectionLines";
import { MatchItem } from "./MatchItem";
import { TaskFooter } from "./TaskFooter";
import { taskView, type TaskViewProps } from "./TaskView";

// Цвета линий: из палитры, пока хватает, дальше близкие к ней
const COLORS = [
  "#1447E6",
  "#FF6B4A",
  "#14805A",
  "#D99A00",
  "#0F1B3D",
  "#B0357A",
  "#3E9BE0",
  "#8A5A2B",
  "#57B98A",
  "#7C4FD0",
];

const HEIGHTS: Record<string, number> = { small: 80, medium: 200, large: 300 };

/** Соединить можно нажатием на левую и правую карточку или перетащив левую на правую */
function MatchPairs({ question, options, attempt }: TaskViewProps) {
  const t = useTranslations("constructor");
  const pairs = toPairs(options);
  const [leftOrder] = useState(() => shuffle(pairs.map((pair) => pair.id)));
  const [connections, setConnections] = useState<Connection[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const nextColor = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const lines = useConnectionLines(containerRef, connections);

  const sizeMode = (question.data?.pairSizeMode as string) || "medium";
  const height = (sizeMode === "custom" && (question.data?.pairHeight as number)) || HEIGHTS[sizeMode] || HEIGHTS.medium;

  const ofLeft = (id: string) => connections.find((c) => c.leftId === id);
  const ofRight = (id: string) => connections.find((c) => c.rightId === id);

  const connect = (leftId: string, rightId: string) => {
    if (ofLeft(leftId) || ofRight(rightId)) return;
    const color = COLORS[nextColor.current++ % COLORS.length];
    setConnections((prev) => [...prev, { leftId, rightId, color }]);
    attempt.reset();
  };

  const disconnect = (leftId: string) => {
    setConnections((prev) => prev.filter((c) => c.leftId !== leftId));
    attempt.reset();
  };

  const clickLeft = (id: string) => {
    if (ofLeft(id)) disconnect(id);
    setSelectedId(ofLeft(id) || selectedId === id ? null : id);
  };

  const clickRight = (id: string) => {
    const connection = ofRight(id);
    if (connection) return disconnect(connection.leftId);
    if (!selectedId) return;
    connect(selectedId, id);
    setSelectedId(null);
  };

  const endDrag = () => {
    setDraggedId(null);
    setHoveredId(null);
  };

  const submit = () => {
    const leftOf = (id: string) => pairs.find((pair) => pair.id === id)?.left.id;
    const rightOf = (id: string) => pairs.find((pair) => pair.id === id)?.right.id;
    const matches = connections.map((c) => [String(leftOf(c.leftId)), String(rightOf(c.rightId))]);
    return attempt.send({ matches: Object.fromEntries(matches) });
  };

  return (
    <div className="w-full space-y-4">
      <div
        className={`text-sm font-semibold transition-colors ${
          connections.length === pairs.length ? "text-leaf" : "text-slate-600"
        }`}
      >
        {connections.length} / {pairs.length} {t("pairsConnected")}
      </div>

      <div ref={containerRef} className="relative w-full">
        <svg className="absolute inset-0 z-10 size-full overflow-visible pointer-events-none">
          {lines.map(({ id, path, color }) => (
            <path
              key={id}
              d={path}
              stroke={color}
              strokeWidth={3}
              fill="none"
              strokeLinecap="round"
              className="connection-line"
            />
          ))}
        </svg>

        <div className="grid grid-cols-2 gap-10 sm:gap-20">
          <div className="space-y-3">
            {leftOrder.map((id) => {
              const pair = pairs.find((p) => p.id === id);
              if (!pair) return null;
              const isDimmed = draggedId !== null && draggedId !== id;
              return (
                <MatchItem
                  key={id}
                  itemId={`left-${id}`}
                  option={pair.left}
                  state={selectedId === id ? "selected" : isDimmed ? "dimmed" : "idle"}
                  color={ofLeft(id)?.color}
                  height={height}
                  onClick={() => clickLeft(id)}
                  draggable={!ofLeft(id)}
                  onDragStart={() => {
                    setDraggedId(id);
                    setSelectedId(null);
                  }}
                  onDragEnd={endDrag}
                />
              );
            })}
          </div>

          <div className="space-y-3">
            {pairs.map(({ id, right }) => (
              <MatchItem
                key={id}
                itemId={`right-${id}`}
                option={right}
                state={hoveredId === id ? "hover" : selectedId || draggedId ? "target" : "idle"}
                color={ofRight(id)?.color}
                height={height}
                onClick={() => clickRight(id)}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!ofRight(id)) setHoveredId(id);
                }}
                onDragLeave={() => setHoveredId(null)}
                onDrop={() => {
                  if (draggedId) connect(draggedId, id);
                  endDrag();
                }}
              />
            ))}
          </div>
        </div>
      </div>

      <TaskFooter attempt={attempt} disabled={connections.length === 0} onSubmit={submit} />
    </div>
  );
}

export const MatchPairsView = taskView(MatchPairs, {
  isEmpty: (question) => toPairs(question.options ?? []).length === 0,
});
