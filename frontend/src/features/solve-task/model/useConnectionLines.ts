import { type RefObject, useEffect, useState } from "react";

export type Connection = { leftId: string; rightId: string; color: string };

/** Кривые между соединёнными карточками. Пересчитываются, когда меняется размер блока */
export function useConnectionLines(containerRef: RefObject<HTMLElement | null>, connections: Connection[]) {
  const [lines, setLines] = useState<{ id: string; path: string; color: string }[]>([]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const rectOf = (id: string) =>
      container.querySelector(`[data-item="${CSS.escape(id)}"]`)?.getBoundingClientRect();

    const draw = () => {
      const origin = container.getBoundingClientRect();
      setLines(
        connections.flatMap(({ leftId, rightId, color }) => {
          const left = rectOf(`left-${leftId}`);
          const right = rectOf(`right-${rightId}`);
          if (!left || !right) return [];
          const x1 = left.right - origin.left;
          const y1 = left.top + left.height / 2 - origin.top;
          const x2 = right.left - origin.left;
          const y2 = right.top + right.height / 2 - origin.top;
          const bend = Math.abs(x2 - x1) * 0.4;
          return [{ id: leftId, color, path: `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}` }];
        })
      );
    };

    // Первый раз срабатывает сразу после observe
    const observer = new ResizeObserver(() => requestAnimationFrame(draw));
    observer.observe(container);
    return () => observer.disconnect();
  }, [containerRef, connections]);

  return lines;
}
