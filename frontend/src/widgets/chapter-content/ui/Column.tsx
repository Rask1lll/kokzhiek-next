"use client";

import { getNextRow, type Widget } from "@/entities/block";
import { useSearchParams } from "@/shared/lib/navigation";
import { AddWidgetButton } from "./AddWidgetButton";
import { WidgetEditor } from "./WidgetEditor";
import { WidgetView } from "./WidgetView";

type ColumnProps = {
  blockId: number;
  columnIndex: number;
  widgets: Widget[];
  className?: string;
};

export function Column({
  blockId,
  columnIndex,
  widgets,
  className,
}: ColumnProps) {
  const params = useSearchParams();
  const isEdit = params.get("edit");

  if (!isEdit) {
    return (
      <div
        className={`flex w-full flex-col gap-5 ${className || ""}`}
      >
        {/* Render existing widgets */}
        {widgets.map((widget) => (
          <WidgetView key={widget.id} widget={widget} />
        ))}
      </div>
    );
  }

  return (
    <div className={`flex w-full flex-col gap-4 p-3 ${className || ""}`}>
      {/* Render existing widgets */}
      {widgets.map((widget) => (
        <WidgetEditor key={widget.id} blockId={blockId} column={columnIndex} widget={widget} />
      ))}

      {/* Add new widget button / empty placeholder */}
      <AddWidgetButton
        className={widgets.length > 0 ? "" : "min-h-24"}
        compact={widgets.length > 0}
        blockId={blockId}
        row={getNextRow(widgets)}
        column={columnIndex}
      />
    </div>
  );
}
