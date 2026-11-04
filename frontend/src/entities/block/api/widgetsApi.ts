import { request, toFormData } from "@/shared/api";
import type { Widget, WidgetData } from "../model/widget";

type NewWidget = {
  type: string;
  data?: WidgetData;
  row?: number;
  column?: number;
  /** Таблица или карусель, внутри которой лежит виджет */
  parent_id?: number;
};

export const createWidget = (blockId: number, { type, data = {}, row = 0, column = 0, parent_id }: NewWidget) =>
  request<Widget>(`/blocks/${blockId}/widgets`, { method: "POST", body: { type, data, row, column, parent_id } });

export const updateWidget = (widgetId: number, data: WidgetData) =>
  request<Widget>(`/widgets/${widgetId}`, { method: "PUT", body: { data } });

export const uploadWidgetFile = (widgetId: number, file: File) =>
  request<Widget>(`/widgets/${widgetId}`, { method: "POST", body: toFormData({ file }) });

export const moveWidget = (widgetId: number, row: number, column: number) =>
  request<Widget>(`/widgets/${widgetId}`, { method: "PUT", body: { row, column } });

export const moveWidgetToBlock = (widgetId: number, blockId: number, row: number, column: number) =>
  request<Widget>(`/widgets/${widgetId}/move-to-block`, { method: "PUT", body: { block_id: blockId, row, column } });

export const deleteWidget = (widgetId: number) => request(`/widgets/${widgetId}`, { method: "DELETE" });
