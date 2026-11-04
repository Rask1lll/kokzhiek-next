"use client";

import { useCallback } from "react";
import { useDebouncedSave } from "@/shared/lib/react";
import { useBlocksStore } from "./blocksStore";
import type { BlockStyle } from "./types";
import * as api from "../api/blocksApi";

export function useBlocks() {
  const {
    blocks,
    chapterId,
    addBlockLocal,
    removeBlockLocal,
    swapBlocksLocal,
    updateBlockStyleLocal,
    updateBlockLayoutLocal,
  } = useBlocksStore();
  const { schedule } = useDebouncedSave();

  const create = useCallback(
    async (layoutType: string) => {
      if (!chapterId) return;
      const result = await api.createBlock(chapterId, layoutType);
      if (result.success) addBlockLocal(result.data);
    },
    [chapterId, addBlockLocal]
  );

  const remove = useCallback(
    async (blockId: number) => {
      const { success } = await api.deleteBlock(blockId);
      if (success) removeBlockLocal(blockId);
      return success;
    },
    [removeBlockLocal]
  );

  /** Меняет блоки местами сразу, а если сервер не принял - возвращает обратно */
  const swap = useCallback(
    async (firstId: number, secondId: number) => {
      if (!chapterId) return;
      swapBlocksLocal(firstId, secondId);
      const order = useBlocksStore.getState().blocks.map((b) => ({ id: b.id, order: b.order }));
      const { success } = await api.updateBlocksOrder(chapterId, order);
      if (!success) swapBlocksLocal(secondId, firstId);
    },
    [chapterId, swapBlocksLocal]
  );

  const updateStyle = useCallback(
    (blockId: number, style: BlockStyle) => {
      updateBlockStyleLocal(blockId, style);
      schedule(blockId, () => api.updateBlock(blockId, { style }));
    },
    [updateBlockStyleLocal, schedule]
  );

  const updateLayout = useCallback(
    async (blockId: number, layoutType: string, newColumnsCount: number) => {
      updateBlockLayoutLocal(blockId, layoutType, newColumnsCount);
      await api.updateBlock(blockId, { layout_type: layoutType });
    },
    [updateBlockLayoutLocal]
  );

  return { blocks, create, remove, swap, updateStyle, updateLayout };
}
