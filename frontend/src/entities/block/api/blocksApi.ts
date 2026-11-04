import { request } from "@/shared/api";
import type { Block, BlockStyle } from "../model/types";

export const createBlock = (chapterId: number, layoutType: string) =>
  request<Block>(`/chapters/${chapterId}/blocks`, { method: "POST", body: { layout_type: layoutType } });

export const updateBlocksOrder = (chapterId: number, order: { id: number; order: number }[]) =>
  request<Block[]>(`/chapters/${chapterId}/blocks/order`, { method: "PUT", body: order });

export const updateBlock = (blockId: number, changes: { layout_type?: string; style?: BlockStyle }) =>
  request<Block>(`/blocks/${blockId}`, { method: "PUT", body: changes });

export const deleteBlock = (blockId: number) => request(`/blocks/${blockId}`, { method: "DELETE" });
