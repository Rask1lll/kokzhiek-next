import type { ReactNode } from "react";
import type { Widget } from "@/entities/block";
import { isTaskWidget } from "@/entities/question";
import { WithSign } from "@/shared/ui/sign";

/** Условный знак виджета. У заданий он хранится в вопросе, и рисует его само задание */
export function WidgetSign({ widget, children }: { widget: Widget; children: ReactNode }) {
  if (isTaskWidget(widget.type)) return children;
  const { signUrl, signSize, signMode } = (widget.data ?? {}) as Record<string, string | undefined>;
  return (
    <WithSign url={signUrl} size={signSize} mode={signMode}>
      {children}
    </WithSign>
  );
}
