"use client";

import { useCallback } from "react";
import { useDebouncedSave } from "@/shared/lib/react";
import { useBlocksStore } from "./blocksStore";
import type { WidgetData } from "./widget";
import * as api from "../api/widgetsApi";

export function useWidgets() {
  const { addWidgetLocal, updateWidgetLocal, removeWidgetLocal } = useBlocksStore();
  const { schedule, cancel } = useDebouncedSave();

  const create = useCallback(
    async (blockId: number, type: string, data: WidgetData = {}, row = 0, column = 0) => {
      const result = await api.createWidget(blockId, { type, data, row, column });
      if (!result.success) return null;
      addWidgetLocal(blockId, result.data);
      return result.data;
    },
    [addWidgetLocal]
  );

  /** На экране меняется сразу, на сервер уходит после паузы в наборе */
  const update = useCallback(
    (widgetId: number, data: WidgetData) => {
      updateWidgetLocal(widgetId, data);
      schedule(widgetId, () => api.updateWidget(widgetId, data));
    },
    [updateWidgetLocal, schedule]
  );

  const uploadFile = useCallback(
    async (widgetId: number, file: File) => {
      const result = await api.uploadWidgetFile(widgetId, file);
      if (!result.success) return null;
      updateWidgetLocal(widgetId, result.data.data ?? {});
      return result.data;
    },
    [updateWidgetLocal]
  );

  const remove = useCallback(
    async (blockId: number, widgetId: number) => {
      cancel(widgetId);
      const { success } = await api.deleteWidget(widgetId);
      if (success) removeWidgetLocal(blockId, widgetId);
      return success;
    },
    [removeWidgetLocal, cancel]
  );

  return { create, update, uploadFile, remove };
}
