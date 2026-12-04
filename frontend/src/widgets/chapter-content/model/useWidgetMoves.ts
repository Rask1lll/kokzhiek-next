import { getColumnsCount, getNextRow, moveWidget, moveWidgetToBlock, useBlocksStore, type Widget } from "@/entities/block";

export type MoveDirection = "up" | "down" | "left" | "right" | "blockUp" | "blockDown";
export type WidgetMoves = Partial<Record<MoveDirection, () => void>>;

/** Куда можно передвинуть виджет. Направления, в которое нельзя, в ответе нет */
export function useWidgetMoves(widget: Widget, blockId: number, column: number): WidgetMoves {
  const { blocks, moveWidgetLocal, moveWidgetToBlockLocal } = useBlocksStore();

  const blockIndex = blocks.findIndex((b) => b.id === blockId);
  const block = blocks[blockIndex];
  if (!block) return {};

  const inColumn = (target: typeof block, index: number) =>
    target.widgets.filter((w) => w.column === index).sort((a, b) => a.row - b.row);

  const place = (id: number, row: number, newColumn: number) => {
    moveWidgetLocal(id, row, newColumn);
    moveWidget(id, row, newColumn);
  };

  const swapWith = (other: Widget | undefined) =>
    other &&
    (() => {
      place(widget.id, other.row, column);
      place(other.id, widget.row, column);
    });

  const toColumn = (target: number) =>
    target >= 0 && target < getColumnsCount(block.layout_type)
      ? () => place(widget.id, getNextRow(inColumn(block, target)), target)
      : undefined;

  const toBlock = (target: typeof block | undefined) =>
    target &&
    (() => {
      const row = getNextRow(inColumn(target, 0));
      moveWidgetToBlockLocal(widget.id, blockId, target.id, row, 0);
      moveWidgetToBlock(widget.id, target.id, row, 0);
    });

  const neighbours = inColumn(block, column);
  const index = neighbours.findIndex((w) => w.id === widget.id);

  // Виджет внутри таблицы или карусели сам не ходит, его двигают вместе с ними
  if (index === -1) return {};

  return {
    up: swapWith(neighbours[index - 1]),
    down: swapWith(neighbours[index + 1]),
    left: toColumn(column - 1),
    right: toColumn(column + 1),
    blockUp: toBlock(blocks[blockIndex - 1]),
    blockDown: toBlock(blocks[blockIndex + 1]),
  };
}
